'use client';

import type { LucideIcon } from 'lucide-react';
import { ConectaCard, SectionHeader } from '@/components/ui/conecta-card';
import { COR_SIT } from './ExpBars';

const fmt = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/');

/** Agenda dos próximos dias: colunas com vencimentos por dia (as de alerta em amarelo, atrasadas acumuladas à esquerda). */
export function ExpAgenda({
  titulo, icon, dias, atrasadas, selected, onSelect,
}: {
  titulo: string; icon: LucideIcon;
  dias: { iso: string; n: number; alerta: boolean }[];
  atrasadas: number;
  selected: string | null; onSelect: (iso: string) => void;
}) {
  const max = Math.max(1, atrasadas, ...dias.map((d) => d.n));
  const Col = ({ label, n, cor, ativo, onClick }: { label: string; n: number; cor: string; ativo?: boolean; onClick?: () => void }) => (
    <button type="button" onClick={onClick} className={`flex flex-col items-center justify-end gap-1 flex-1 min-w-[26px] ${selected && !ativo ? 'opacity-45' : ''}`} title={`${label}: ${n}`}>
      <span className="text-[10px] font-bold tabular-nums text-conecta-primary">{n || ''}</span>
      <span className="w-full rounded-t" style={{ height: `${Math.max(n ? 4 : 1, (n / max) * 110)}px`, background: cor, outline: ativo ? '2px solid #E8621A' : undefined }} />
      <span className="text-[9px] text-conecta-muted tabular-nums">{label}</span>
    </button>
  );
  return (
    <ConectaCard noPadding>
      <div className="p-5 pb-2"><SectionHeader label={titulo} icon={icon} /></div>
      <div className="px-5 pb-5 pt-3 flex items-end gap-1 overflow-x-auto">
        <Col label="Atras." n={atrasadas} cor={COR_SIT.atrasada} />
        <span className="self-stretch w-px bg-conecta-primary/15 mx-1" />
        {dias.map((d) => (
          <Col key={d.iso} label={fmt(d.iso)} n={d.n} cor={d.alerta ? COR_SIT.alerta : COR_SIT.prazo} ativo={selected === d.iso} onClick={() => onSelect(d.iso)} />
        ))}
      </div>
    </ConectaCard>
  );
}
