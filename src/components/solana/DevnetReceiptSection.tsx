import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { Wallet, Link2, ExternalLink, CheckCircle2, XCircle, Loader2, ShieldCheck, LogOut } from 'lucide-react';
import { usePortfolio } from '@/hooks/usePortfolio';
import { portfolioStore } from '@/services/portfolioStore';
import {
  buildMemoJson,
  confirmTransaction,
  explorerTxUrl,
  getConnection,
  sendMemoTransaction,
} from '@/services/solanaDevnet';
import { formatPrice, formatShares } from '@/utils/format';

type ReceiptState =
  | { status: 'idle' }
  | { status: 'awaiting-approval' }
  | { status: 'submitting' }
  | { status: 'confirmed'; signature: string }
  | { status: 'failed'; error: string };

export function DevnetReceiptSection() {
  const portfolio = usePortfolio();
  const {
    publicKey,
    sendTransaction,
    connected,
    connecting,
    disconnect,
  } = useWallet() as unknown as {
    publicKey: { toBase58(): string } | null;
    sendTransaction: ((tx: unknown, connection: unknown) => Promise<string>) | undefined;
    connected: boolean;
    connecting: boolean;
    disconnect: () => Promise<void>;
  };
  const { setVisible } = useWalletModal() as { setVisible: (v: boolean) => void };
  const [state, setState] = useState<ReceiptState>({ status: 'idle' });

  // The most recent trade is the receipt candidate; only if it has no
  // signature yet (prevents duplicate receipts for the same trade).
  const lastTrade = portfolio.tradeHistory[0];
  const eligible =
    lastTrade &&
    !lastTrade.receiptSignature &&
    state.status !== 'awaiting-approval' &&
    state.status !== 'submitting';

  const recordReceipt = async () => {
    if (!lastTrade || !publicKey || !sendTransaction) return;
    setState({ status: 'awaiting-approval' });
    try {
      const memo = buildMemoJson({
        app: 'OddsPilot',
        v: 1,
        marketId: lastTrade.marketId,
        action: lastTrade.side,
        shares: lastTrade.shares,
        price: lastTrade.price,
        ts: lastTrade.timestamp,
      });

      setState({ status: 'submitting' });
      const signature = await sendMemoTransaction(
        { publicKey, sendTransaction },
        memo,
      );

      const connection = getConnection();
      const result = await confirmTransaction(connection, signature);
      if (result.value.err) {
        throw new Error('Transaction failed on-chain.');
      }

      portfolioStore.attachReceipt(lastTrade.id, signature);
      setState({ status: 'confirmed', signature });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message.length > 140
            ? err.message.slice(0, 140) + '…'
            : err.message
          : 'Unexpected error.';
      // Wallet-rejected requests land here too — surface a plain message.
      const friendly = /user rejected|denied/i.test(message)
        ? 'Request was rejected in your wallet. No transaction was sent.'
        : /insufficient|0x1|lamport/i.test(message)
          ? 'Not enough Devnet SOL to pay the transaction fee. Use a Solana faucet to get free test SOL.'
          : message;
      setState({ status: 'failed', error: friendly });
    }
  };

  if (!connected) {
    return (
      <div className="card p-4 space-y-3">
        <SectionHeader />
        <p className="text-xs text-ink-400 leading-relaxed">
          Connect a Solana wallet (Solflare or Phantom) to optionally record a
          tamper-proof receipt of your simulated trades on Solana Devnet.
          Connecting never exposes your seed phrase or private keys.
        </p>
        <button
          onClick={() => setVisible(true)}
          className="btn-primary w-full text-sm flex items-center justify-center gap-2"
        >
          <Wallet className="h-4 w-4" />
          {connecting ? 'Connecting…' : 'Connect Solflare Wallet'}
        </button>
        <p className="text-[11px] text-ink-500 flex items-start gap-1.5 leading-relaxed">
          <ShieldCheck className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          Wallet connection is read-only until you approve a transaction. All
          trading stays simulated — Devnet receipts use test SOL only.
        </p>
      </div>
    );
  }

  return (
    <div className="card p-4 space-y-3">
      <SectionHeader
        address={publicKey ? shortAddress(publicKey.toBase58()) : undefined}
        onDisconnect={() => {
          setState({ status: 'idle' });
          void disconnect();
        }}
      />

      <p className="text-xs text-ink-300 leading-relaxed">
        Your most recent paper trade:
        {lastTrade ? (
          <span className="text-gray-200 font-medium">
            {' '}{lastTrade.side === 'buy' ? 'Bought' : 'Sold'} {formatShares(lastTrade.shares)}{' '}
            {lastTrade.outcomeLabel} @ {formatPrice(lastTrade.price)}
          </span>
        ) : (
          <span className="text-ink-400"> none yet.</span>
        )}
      </p>

      {!lastTrade ? (
        <p className="text-xs text-ink-400">Make a paper trade first, then record its receipt here.</p>
      ) : lastTrade.receiptSignature ? (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm text-success-400">
            <CheckCircle2 className="h-4 w-4" />
            Receipt confirmed on Devnet.
          </div>
          <ExplorerLink signature={lastTrade.receiptSignature} />
        </div>
      ) : state.status === 'confirmed' ? (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm text-success-400">
            <CheckCircle2 className="h-4 w-4" />
            Receipt confirmed on Devnet.
          </div>
          <ExplorerLink signature={state.signature} />
        </div>
      ) : (
        <>
          {state.status === 'idle' && (
            <button
              onClick={recordReceipt}
              disabled={!eligible}
              className="btn-secondary w-full text-sm flex items-center justify-center gap-2"
            >
              <Link2 className="h-4 w-4" />
              Record receipt on Devnet
            </button>
          )}
          {state.status === 'awaiting-approval' && (
            <div className="flex items-center gap-2 text-sm text-gold-400 px-3 py-2.5 rounded-lg bg-gold-500/10 border border-gold-500/20">
              <Loader2 className="h-4 w-4 animate-spin" />
              Awaiting approval in your wallet…
            </div>
          )}
          {state.status === 'submitting' && (
            <div className="flex items-center gap-2 text-sm text-teal-400 px-3 py-2.5 rounded-lg bg-teal-600/10 border border-teal-600/20">
              <Loader2 className="h-4 w-4 animate-spin" />
              Submitting transaction to Devnet…
            </div>
          )}
          {state.status === 'failed' && (
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-sm text-danger-400 px-3 py-2.5 rounded-lg bg-danger-500/10 border border-danger-500/20 break-words">
                <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
                {state.error}
              </div>
              <button
                onClick={recordReceipt}
                className="btn-secondary w-full text-sm flex items-center justify-center gap-2"
              >
                <Link2 className="h-4 w-4" />
                Try again
              </button>
            </div>
          )}
        </>
      )}

      <p className="text-[11px] text-ink-500 flex items-start gap-1.5 leading-relaxed">
        <ShieldCheck className="h-3.5 w-3.5 mt-0.5 shrink-0" />
        This transaction records a paper-trade receipt only — it does not execute
        a real trade, transfer SOL or tokens, or move any funds. You approve and
        sign every transaction in your wallet; nothing is ever signed automatically.
      </p>
    </div>
  );
}

function SectionHeader({ address, onDisconnect }: { address?: string; onDisconnect?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold text-gray-100 flex items-center gap-2">
        <Wallet className="h-4 w-4 text-teal-400" />
        Solana Devnet Receipts
      </h3>
      <div className="flex items-center gap-2 shrink-0">
        {address && (
          <span className="text-xs font-mono text-ink-300 hidden sm:inline">{address}</span>
        )}
        <span className="badge bg-gold-500/15 text-gold-400 border border-gold-500/20">DEVNET</span>
        {onDisconnect && (
          <button
            onClick={onDisconnect}
            title="Disconnect wallet"
            className="text-ink-400 hover:text-danger-400 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function shortAddress(addr: string): string {
  return addr.length > 12 ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : addr;
}

function ExplorerLink({ signature }: { signature: string }) {
  return (
    <a
      href={explorerTxUrl(signature)}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs text-teal-400 hover:text-teal-300 flex items-center gap-1.5 break-all"
    >
      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      <span className="font-mono">{signature.slice(0, 16)}…{signature.slice(-8)}</span>
    </a>
  );
}
