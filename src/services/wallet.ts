type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

declare global {
  interface Window {
    ethereum?: EthereumProvider
  }
}

export const SEPOLIA_CHAIN_ID = '0xaa36a7'
export const SEPOLIA_CHAIN_ID_DECIMAL = 11155111
export const SEPOLIA_EXPLORER = 'https://sepolia.etherscan.io'
export const SEPOLIA_CONTRACT_ADDRESS: string =
  import.meta.env.VITE_CONTRACT_ADDRESS ?? '0x1E857D23Af68ec39a39b3336f071AA5967A6724d'

// keccak256("bagisYap(uint256)") ilk 4 byte
const BAGIS_YAP_SELECTOR = '0x8a503c76'

export const metaMaskVarMi = () => typeof window !== 'undefined' && !!window.ethereum

function provider(): EthereumProvider {
  if (!metaMaskVarMi() || !window.ethereum) {
    throw new Error('MetaMask yüklü değil. Lütfen MetaMask tarayıcı eklentisini kurup sayfayı yenileyin.')
  }
  return window.ethereum
}

function mapEthereumError(err: unknown, fallback: string): Error {
  const e = err as { code?: number; message?: string; data?: { message?: string } } | undefined
  const code = e?.code
  const msg = `${e?.message ?? ''} ${e?.data?.message ?? ''}`.toLowerCase()

  if (code === 4001 || msg.includes('user rejected') || msg.includes('user denied')) {
    return new Error('İşlem veya cüzdan bağlantısı kullanıcı tarafından reddedildi.')
  }
  if (msg.includes('429') || msg.includes('too many requests') || msg.includes('rate limit')) {
    return new Error('Blockchain RPC sunucusu yoğun (429 Too Many Requests). Lütfen biraz bekleyip tekrar deneyin.')
  }
  if (msg.includes('insufficient funds')) {
    return new Error('Yetersiz ETH bakiyesi. Bağış tutarı ve gas ücreti için yeterli Sepolia ETH bulunmuyor.')
  }
  if (msg.includes('gas') && (msg.includes('too low') || msg.includes('exceeds') || msg.includes('underpriced'))) {
    return new Error('Gas ücreti yetersiz. Lütfen MetaMask üzerinden gas ayarlarını kontrol edin.')
  }
  if (msg.includes('execution reverted') || msg.includes('revert')) {
    return new Error('Akıllı sözleşme işlemi reddetti. Kampanya numarasını ve bağış tutarını kontrol edin.')
  }
  if (msg.includes('network') || msg.includes('rpc') || msg.includes('failed to fetch')) {
    return new Error('Blockchain RPC ağına bağlanılamadı. İnternet ve Sepolia ağ ayarlarınızı kontrol edin.')
  }
  if (err instanceof Error && err.message && !err.message.includes('{')) {
    return err
  }
  return new Error(fallback)
}

export async function cuzdanBagla(): Promise<string> {
  try {
    const accounts = (await provider().request({
      method: 'eth_requestAccounts',
    })) as string[]
    if (!accounts?.length) {
      throw new Error('Cüzdan hesabı seçilmedi.')
    }
    return accounts[0]
  } catch (err) {
    throw mapEthereumError(err, 'Cüzdan bağlantısı kurulamadı.')
  }
}

export async function sepoliaAginaGec(): Promise<void> {
  try {
    const chainId = (await provider().request({ method: 'eth_chainId' })) as string
    if (chainId?.toLowerCase() === SEPOLIA_CHAIN_ID) return

    try {
      await provider().request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SEPOLIA_CHAIN_ID }],
      })
    } catch (switchErr) {
      const code = (switchErr as { code?: number } | undefined)?.code
      if (code === 4902) {
        await provider().request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: SEPOLIA_CHAIN_ID,
              chainName: 'Ethereum Sepolia',
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'ETH', decimals: 18 },
              rpcUrls: ['https://rpc.sepolia.org'],
              blockExplorerUrls: [SEPOLIA_EXPLORER],
            },
          ],
        })
      } else {
        throw switchErr
      }
    }

    const updatedChainId = (await provider().request({ method: 'eth_chainId' })) as string
    if (updatedChainId?.toLowerCase() !== SEPOLIA_CHAIN_ID) {
      throw new Error(
        `Yanlış ağ seçildi. Lütfen MetaMask üzerinden Ethereum Sepolia (Chain ID: ${SEPOLIA_CHAIN_ID_DECIMAL}) ağına geçin.`
      )
    }
  } catch (err) {
    throw mapEthereumError(
      err,
      `Yanlış ağ seçildi. Lütfen MetaMask üzerinden Ethereum Sepolia (Chain ID: ${SEPOLIA_CHAIN_ID_DECIMAL}) ağına geçin.`
    )
  }
}

/** "0.05" gibi ondalık ETH metnini wei (BigInt) değerine çevirir. */
export function ethToWei(amount: string): bigint {
  const clean = amount.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,18})?$/.test(clean)) {
    throw new Error('Geçerli bir tutar girin (en fazla 18 ondalık basamak).')
  }
  const [whole, frac = ''] = clean.split('.')
  const wei = BigInt(whole) * 10n ** 18n + BigInt(frac.padEnd(18, '0'))
  if (wei <= 0n) throw new Error('Tutar sıfırdan büyük olmalıdır.')
  return wei
}

export function ethToWeiHex(amount: string): string {
  return '0x' + ethToWei(amount).toString(16)
}

/** BagisSozlesmesi.bagisYap(uint256 kampanyaId) ABI verisini üretir. */
export function encodeBagisYapData(kampanyaId: number): string {
  if (!Number.isInteger(kampanyaId) || kampanyaId <= 0) {
    throw new Error('Geçersiz kampanya ID.')
  }
  const encodedId = BigInt(kampanyaId).toString(16).padStart(64, '0')
  return `${BAGIS_YAP_SELECTOR}${encodedId}`
}

export async function mesajImzala(address: string, message: string): Promise<string> {
  try {
    const signature = (await provider().request({
      method: 'personal_sign',
      params: [message, address],
    })) as string
    if (!signature) throw new Error('İmza alınamadı.')
    return signature
  } catch (err) {
    throw mapEthereumError(err, 'Cüzdan doğrulama imzası alınamadı.')
  }
}

export async function bakiyeVeGasKontrolEt(
  from: string,
  valueWei: bigint,
  to: string,
  data: string
): Promise<void> {
  try {
    const valueHex = '0x' + valueWei.toString(16)
    const [balanceHex, gasPriceHex, estimatedGasHex] = (await Promise.all([
      provider().request({ method: 'eth_getBalance', params: [from, 'latest'] }),
      provider().request({ method: 'eth_gasPrice' }),
      provider().request({
        method: 'eth_estimateGas',
        params: [{ from, to, value: valueHex, data }],
      }),
    ])) as [string, string, string]

    const balance = BigInt(balanceHex)
    const gasPrice = BigInt(gasPriceHex)
    const estimatedGas = BigInt(estimatedGasHex)
    const requiredTotal = valueWei + estimatedGas * gasPrice

    if (balance < requiredTotal) {
      throw new Error(
        'Yetersiz ETH bakiyesi. Bağış tutarı ve tahmini gas ücreti için yeterli Sepolia ETH bulunmuyor.'
      )
    }
  } catch (err) {
    throw mapEthereumError(
      err,
      'Bakiye veya gas tahmini kontrol edilemedi. Sepolia ETH bakiyenizi kontrol edin.'
    )
  }
}

export async function bagisSozlesmesineGonder(
  from: string,
  kampanyaId: number,
  amountEth: string
): Promise<string> {
  await sepoliaAginaGec()
  const valueWei = ethToWei(amountEth)
  const valueHex = '0x' + valueWei.toString(16)
  const data = encodeBagisYapData(kampanyaId)

  await bakiyeVeGasKontrolEt(from, valueWei, SEPOLIA_CONTRACT_ADDRESS, data)

  try {
    const hash = (await provider().request({
      method: 'eth_sendTransaction',
      params: [
        {
          from,
          to: SEPOLIA_CONTRACT_ADDRESS,
          value: valueHex,
          data,
        },
      ],
    })) as string

    if (!hash || !/^0x[0-9a-fA-F]{64}$/.test(hash)) {
      throw new Error('Geçerli bir işlem hash değeri alınamadı.')
    }
    return hash
  } catch (err) {
    throw mapEthereumError(err, 'İşlem MetaMask üzerinden tamamlanamadı.')
  }
}

export async function islemMakbuzunuBekle(
  txHash: string,
  maxDeneme = 60,
  beklemeMs = 2500
): Promise<void> {
  for (let i = 0; i < maxDeneme; i++) {
    try {
      const receipt = (await provider().request({
        method: 'eth_getTransactionReceipt',
        params: [txHash],
      })) as { status?: string } | null

      if (receipt) {
        if (receipt.status === '0x1') return
        throw new Error('Blockchain işlemi başarısız oldu (akıllı sözleşme işlemi geri çevirdi).')
      }
    } catch (err) {
      const mapped = mapEthereumError(err, 'İşlem makbuzu kontrol edilemedi.')
      if (mapped.message.includes('başarısız')) throw mapped
    }

    await new Promise((resolve) => setTimeout(resolve, beklemeMs))
  }

  throw new Error('İşlem henüz blokzincirde onaylanmadı (beklemede). Lütfen daha sonra Hesabım sayfasından kontrol edin.')
}

export const kisalt = (value: string, head = 6, tail = 4) =>
  value.length > head + tail + 3 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value
