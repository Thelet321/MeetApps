import { formatAgorot } from "@/lib/money";

export function PriceTag({ agorot, className = "" }: { agorot: number; className?: string }) {
  return <span className={`font-bold ${className}`}>{formatAgorot(agorot)}</span>;
}
