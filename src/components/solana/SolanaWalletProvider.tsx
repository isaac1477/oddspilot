import { type ReactNode, type FC, type ComponentProps } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { SOLANA_RPC } from '@/services/solanaDevnet';
import '@solana/wallet-adapter-react-ui/styles.css';

// The adapter packages ship React 19-era return types; reconcile for React 18.
type AnyFC<P> = FC<P> | ((props: P) => ReactNode);
const ConnectionProviderAny = ConnectionProvider as unknown as AnyFC<ComponentProps<typeof ConnectionProvider>>;
const WalletProviderAny = WalletProvider as unknown as AnyFC<ComponentProps<typeof WalletProvider>>;
const WalletModalProviderAny = WalletModalProvider as unknown as AnyFC<ComponentProps<typeof WalletModalProvider>>;

interface SolanaWalletProviderProps {
  children: ReactNode;
}

// Phantom and Solflare both implement the Solana Wallet Standard, so the
// adapter detects them automatically — no per-wallet packages needed.
export function SolanaWalletProvider({ children }: SolanaWalletProviderProps) {
  return (
    <ConnectionProviderAny endpoint={SOLANA_RPC}>
      <WalletProviderAny wallets={[]} autoConnect={false}>
        <WalletModalProviderAny>{children}</WalletModalProviderAny>
      </WalletProviderAny>
    </ConnectionProviderAny>
  );
}
