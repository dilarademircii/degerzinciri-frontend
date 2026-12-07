type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}

declare global {
  interface Window {
    ethereum?: EthereumProvider
  }
}

export const SEPOLIA_CHAIN_ID = '0xaa36a7'
export const SEPOLIA_EXPLORER = 'https://sepolia.etherscan.io'

export const metaMaskVarMi = () => typeof window !== 'undefined' && !!window.ethereum

function provider(): EthereumProvider {
  if (!window.ethereum) {
    throw new Error('MetaMask bulunamadı. Lütfen MetaMask eklentisini kurun.')
  }
  return window.ethereum
}

export async function cuzdanBagla(): Promise<string> {
  const accounts = (await provider().request({
    method: 'eth_requestAccounts',
  })) as string[]
  if (!accounts?.length) throw new Error('Cüzdan hesabı seçilmedi.')
  return accounts[0]
}

export async function sepoliaAginaGec(): Promise<void> {
  const chainId = (await provider().request({ method: 'eth_chainId' })) as string
  if (chainId?.toLowerCase() === SEPOLIA_CHAIN_ID) return
  try {
    await provider().request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: SEPOLIA_CHAIN_ID }],
    })
  } catch {
    throw new Error('Lütfen MetaMask üzerinden Sepolia test ağına geçin.')
  }
}

/** "0.05" gibi ondalık ETH metnini wei (hex) değerine çevirir. */
export function ethToWeiHex(amount: string): string {
  const clean = amount.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,18})?$/.test(clean)) {
    throw new Error('Geçerli bir tutar girin (en fazla 18 ondalık basamak).')
  }
  const [whole, frac = ''] = clean.split('.')
  const wei = BigInt(whole) * 10n ** 18n + BigInt(frac.padEnd(18, '0'))
  if (wei <= 0n) throw new Error('Tutar sıfırdan büyük olmalıdır.')
  return '0x' + wei.toString(16)
}

export async function bagisGonder(
  from: string,
  to: string,
  amountEth: string
): Promise<string> {
  await sepoliaAginaGec()
  const hash = (await provider().request({
    method: 'eth_sendTransaction',
    params: [{ from, to, value: ethToWeiHex(amountEth) }],
  })) as string
  return hash
}

export const kisalt = (value: string, head = 6, tail = 4) =>
  value.length > head + tail + 3 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value