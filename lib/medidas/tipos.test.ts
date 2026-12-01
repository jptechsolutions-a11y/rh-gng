import { describe, expect, it } from 'vitest';
import { contaNoHistorico, resumoMedida, rotuloStatusMedida } from './tipos';

describe('medidas', () => {
  it('resumo da suspensão usa singular e plural', () => {
    expect(resumoMedida({ tipo: 'suspensao', diasSuspensao: 1 })).toBe('Suspensão de 1 dia');
    expect(resumoMedida({ tipo: 'suspensao', diasSuspensao: 3 })).toBe('Suspensão de 3 dias');
    expect(resumoMedida({ tipo: 'advertencia', diasSuspensao: null })).toBe('Advertência');
  });
  it('status no feminino', () => {
    expect(rotuloStatusMedida('solicitado')).toBe('Solicitada');
    expect(rotuloStatusMedida('aplicado')).toBe('Aplicada');
  });
  it('recusada não conta no histórico', () => {
    expect(contaNoHistorico({ status: 'recusado' })).toBe(false);
    expect(contaNoHistorico({ status: 'solicitado' })).toBe(true);
    expect(contaNoHistorico({ status: 'aplicado' })).toBe(true);
  });
});
