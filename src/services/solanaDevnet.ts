import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';

export const SOLANA_CLUSTER = 'devnet';
export const SOLANA_RPC = 'https://api.devnet.solana.com';

// Official Solana Memo program (Memo v2), verified on Devnet and Mainnet.
export const MEMO_PROGRAM_ID = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXqaDLKEbNsF';

export function getConnection(): Connection {
  return new Connection(SOLANA_RPC, 'confirmed');
}

export function explorerTxUrl(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function explorerAddressUrl(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=devnet`;
}

export interface ReceiptPayload {
  app: 'OddsPilot';
  v: 1;
  marketId: string;
  action: 'buy' | 'sell';
  shares: number;
  price: number;
  ts: number;
}

export function buildMemoJson(r: ReceiptPayload): string {
  return JSON.stringify({
    app: r.app,
    v: r.v,
    marketId: r.marketId,
    action: r.action,
    shares: r.shares,
    price: r.price,
    ts: r.ts,
  });
}

interface WalletLike {
  publicKey: PublicKey;
  sendTransaction: (tx: Transaction, connection: Connection) => Promise<string>;
}

// Builds a memo-only transaction, sends it via the connected wallet adapter
// (which prompts the user to approve and sign), and returns the signature.
export async function sendMemoTransaction(
  payer: WalletLike,
  memo: string,
): Promise<string> {
  const connection = getConnection();

  const tx = new Transaction().add(
    new TransactionInstruction({
      keys: [{ pubkey: new PublicKey(payer.publicKey.toBase58()), isSigner: true, isWritable: false }],
      programId: new PublicKey(MEMO_PROGRAM_ID),
      data: Buffer.from(memo, 'utf8'),
    }),
  );

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer.publicKey;

  return payer.sendTransaction(tx, connection);
}

export async function confirmTransaction(connection: Connection, signature: string) {
  const latest = await connection.getLatestBlockhash();
  return connection.confirmTransaction(
    { signature, blockhash: latest.blockhash, lastValidBlockHeight: latest.lastValidBlockHeight },
    'confirmed',
  );
}

export { LAMPORTS_PER_SOL };
