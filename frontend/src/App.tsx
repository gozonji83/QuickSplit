import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, formatDistanceToNow, shortAddr } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "split", type: "function", stateMutability: "payable", inputs: [{ name: "recipients", type: "address[]" }, { name: "note", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getSplit", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "sender", type: "address" }, { name: "recipients", type: "address[]" }, { name: "totalAmount", type: "uint256" }, { name: "perPerson", type: "uint256" }, { name: "note", type: "string" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMySplits", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "totalSplits", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#a5b4fc";

function SplitCard({ id }: { id: bigint }) {
  const { data: split } = useReadContract({ address: ADDR, abi: ABI, functionName: "getSplit", args: [id] });
  if (!split) return null;
  const s = split as any;
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, borderLeft: `3px solid ${ACCENT}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 12, color: ACCENT, fontWeight: 700 }}>#{id.toString()}</span>
        <span style={{ fontSize: 11, color: "#64748b" }}>{formatDistanceToNow(Number(s.createdAt))}</span>
      </div>
      <div style={{ fontSize: 14, color: "#e2e8f0", marginBottom: 4 }}>{s.note || "No note"}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: ACCENT, marginBottom: 6 }}>{formatUSDC(s.totalAmount)} USDC</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>
        {formatUSDC(s.perPerson)} per person • {s.recipients.length} recipients
      </div>
      <div style={{ fontSize: 11, color: "#475569" }}>From: {shortAddr(s.sender)}</div>
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"history" | "split">("split");
  const [recipients, setRecipients] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("0.01");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalSplits" });
  const { data: myIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMySplits", query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchMy(); setRecipients(""); setNote(""); setTxHash(undefined); setTab("history"); } }, [isSuccess]);

  const ids = (myIds as bigint[]) ?? [];
  const recipientList = recipients.split("\n").map(r => r.trim()).filter(r => r.startsWith("0x")) as `0x${string}`[];

  const doSplit = () => {
    if (recipientList.length < 2) return;
    writeContract({
      address: ADDR, abi: ABI, functionName: "split",
      args: [recipientList, note],
      value: parseEther(amount)
    }, { onSuccess: h => setTxHash(h) });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>⚡ QuickSplit</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} splits done</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["split", "history"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "split" ? "New Split" : "My Splits"}
            </button>
          ))}
        </div>

        {tab === "split" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Total Amount (USDC)</div>
                  <input value={amount} onChange={e => setAmount(e.target.value)} type="number" step="0.001" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Recipients (one address per line, 2–20)</div>
                  <textarea value={recipients} onChange={e => setRecipients(e.target.value)} placeholder={"0xAlice...\n0xBob...\n0xCarol..."} rows={4} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 12, resize: "vertical", boxSizing: "border-box" }} />
                  {recipientList.length > 0 && <div style={{ fontSize: 11, color: ACCENT, marginTop: 4 }}>{recipientList.length} recipients • {parseFloat(amount) > 0 ? (parseFloat(amount) / recipientList.length).toFixed(4) : "0"} each</div>}
                </div>
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="Split note (optional)" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 14 }} />
                <button onClick={doSplit} disabled={recipientList.length < 2 || isPending} style={{ width: "100%", padding: 12, background: recipientList.length >= 2 ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: recipientList.length >= 2 ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Splitting..." : isSuccess ? "✅ Split Done!" : `⚡ Split ${amount} USDC`}
                </button>
              </>
            )}
          </div>
        )}

        {tab === "history" && (
          !address ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet first</div> :
            ids.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No splits yet.</div> :
              [...ids].reverse().map(id => <SplitCard key={id.toString()} id={id} />)
        )}
      </div>
    </div>
  );
}
