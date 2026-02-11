
import React, { useState, useEffect, useMemo } from 'react';
import { 
  OccurrenceType, 
  RiskLevel, 
  UrgencyLevel, 
  VistoriaData 
} from './types';
import VoiceInput from './components/VoiceInput';
import SignaturePad from './components/SignaturePad';
import { formalizeTechnicalNotes } from './services/geminiService';

const STORAGE_KEY = 'defesa_civil_vistoria_v11';
const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

// ATENÇÃO: É necessário um Client ID válido para o envio direto via API.
// Caso não possua, o sistema informará o erro 401/400.
const GMAIL_CLIENT_ID = 'SEU_CLIENT_ID_REAL.apps.googleusercontent.com'; 

const CuritibaLogo = () => (
  <svg viewBox="0 0 200 200" className="h-20 w-20 drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
    <circle cx="100" cy="100" r="95" fill="#1e3a8a" />
    <path d="M30,80 L170,80 L170,140 L30,140 Z" fill="white" />
    <text x="100" y="70" fontSize="16" fontWeight="900" textAnchor="middle" fill="white" fontFamily="Arial, sans-serif">DEFESA CIVIL</text>
    <path d="M165,85 L100,85 L85,110 L105,110 L115,95 L165,95 Z" fill="#f97316" />
    <path d="M35,135 L100,135 L115,110 L95,110 L85,125 L35,125 Z" fill="#f97316" />
    <path d="M100,95 L120,130 L80,130 Z" fill="#1e3a8a" />
    <text x="100" y="158" fontSize="16" fontWeight="900" textAnchor="middle" fill="white" fontFamily="Arial, sans-serif">CURITIBA</text>
  </svg>
);

const App: React.FC = () => {
  const [formData, setFormData] = useState<VistoriaData>({
    data: new Date().toISOString().split('T')[0],
    hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    endereco: '',
    bairro: '',
    tecnicoResponsavel: '',
    artNumber: '',
    profissao: '',
    tipoOcorrencia: [OccurrenceType.QUEDA_ARVORE],
    outroTipo: '',
    classificacaoRisco: RiskLevel.BAIXO,
    descricaoRisco: '',
    necessitaEmpresa: false,
    tipoServico: '',
    urgencia: UrgencyLevel.PROGRAMAVEL,
    nomeFuncionarioContratada: '',
    funcaoFuncionarioContratada: '',
    artNumeroContratada: '',
    vinculoEmpregaticio: '',
    justificativaAcionamento: '',
    enquadramentoContrato: '',
    metodoMedicao: '',
    metodoCalculoTipo: '',
    quantitativo: '',
    conferenciaFiscal: false,
    fotoAntes: '',
    fotoDepois: '',
    videoOcorrencia: '',
    fotos: [],
    observacoesTecnicas: '',
    assinaturaFiscal: '',
    nomeLegivelFiscal: '',
    matriculaFiscal: ''
  });

  const [isExporting, setIsExporting] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [gmailStatus, setGmailStatus] = useState<'idle' | 'auth' | 'sending' | 'success' | 'error'>('idle');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try { setFormData(prev => ({ ...prev, ...JSON.parse(saved) })); } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
    }, 1500);
    return () => clearTimeout(timer);
  }, [formData]);

  const handleInputChange = (field: keyof VistoriaData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleTipologia = (type: OccurrenceType) => {
    const currentTypes = [...formData.tipoOcorrencia];
    const index = currentTypes.indexOf(type);
    if (index > -1) {
      currentTypes.splice(index, 1);
    } else {
      currentTypes.push(type);
    }
    handleInputChange('tipoOcorrencia', currentTypes);
  };

  const handleAiFormalize = async (field: keyof VistoriaData) => {
    const text = formData[field] as string;
    if (!text || text.length < 5) return;
    setIsAiLoading(true);
    try {
      const formalized = await formalizeTechnicalNotes(text);
      handleInputChange(field, formalized);
    } catch (error) {
      console.error(error);
      alert("Erro ao formalizar via IA.");
    } finally { setIsAiLoading(false); }
  };

  const handleFileUpload = (field: keyof VistoriaData, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => handleInputChange(field, reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const exportPdf = async () => {
    if (!formData.fotoAntes || !formData.fotoDepois) {
      alert("⚠️ As fotos de 'Antes' e 'Depois' são obrigatórias.");
      return;
    }
    const element = document.getElementById('vistoria-report');
    if (!element) return;
    setIsExporting(true);
    const opt = {
      margin: 10,
      filename: `VISTORIA_DC_SIDC_${formData.data}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, allowTaint: true, backgroundColor: '#ffffff', windowWidth: 850 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    try {
      // @ts-ignore
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error(error);
      window.print();
    } finally { setIsExporting(false); }
  };

  const generateExcelContent = () => {
    const dataRows = [
      ["RELATÓRIO DE VISTORIA - DEFESA CIVIL CURITIBA"],
      ["CAMPO", "VALOR"],
      ["Data", formData.data],
      ["Hora", formData.hora],
      ["Endereço", formData.endereco],
      ["Tipologias Selecionadas", formData.tipoOcorrencia.join(", ")],
      ["Risco", formData.classificacaoRisco],
      ["Memorial", formData.descricaoRisco],
      ["Método Cálculo", formData.metodoMedicao],
      ["Tipo Cálculo", formData.metodoCalculoTipo],
      ["Quantitativo", formData.quantitativo],
      ["Funcionário Contratada", formData.nomeFuncionarioContratada],
      ["ART Contratada", formData.artNumeroContratada],
      ["Fiscal Responsável", formData.nomeLegivelFiscal],
      ["Matrícula Fiscal", formData.matriculaFiscal]
    ];
    return "\uFEFF" + dataRows.map(row => row.map(cell => `"${(cell || "").toString().replace(/"/g, '""')}"`).join(";")).join("\n");
  };

  const exportExcel = () => {
    const csvContent = generateExcelContent();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Vistoria_${formData.data}.xls`;
    link.click();
  };

  const base64UrlEncode = (str: string) => {
    return btoa(unescape(encodeURIComponent(str)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  };

  const sendGmail = async () => {
    if (GMAIL_CLIENT_ID.includes('SEU_CLIENT_ID')) {
      const msg = "Para usar o envio direto via Gmail, você precisa configurar um 'ID de Cliente' no Google Cloud. Deseja baixar a planilha localmente em vez disso?";
      if (confirm(msg)) exportExcel();
      return;
    }

    setGmailStatus('auth');
    try {
      const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
        client_id: GMAIL_CLIENT_ID,
        scope: GMAIL_SCOPE,
        callback: async (tokenResponse: any) => {
          if (tokenResponse.error !== undefined) {
            console.error("Autenticação falhou:", tokenResponse);
            setGmailStatus('error');
            alert(`Erro Google Auth: ${tokenResponse.error_description || tokenResponse.error}`);
            return;
          }

          setGmailStatus('sending');
          try {
            const csvContent = generateExcelContent();
            const fileName = `Vistoria_${formData.data.replace(/-/g, '')}.xls`;
            const base64Content = btoa(unescape(encodeURIComponent(csvContent)));

            const boundary = "boundary_dc_curitiba_sidcm";
            const emailParts = [
              `To: msb2018msb@gmail.com`,
              `Subject: =?utf-8?B?${btoa(unescape(encodeURIComponent(`RELATÓRIO VISTORIA: ${formData.endereco}`)))}?=`,
              "MIME-Version: 1.0",
              `Content-Type: multipart/mixed; boundary="${boundary}"`,
              "",
              `--${boundary}`,
              "Content-Type: text/plain; charset=\"UTF-8\"",
              "Content-Transfer-Encoding: 7bit",
              "",
              `Relatório Automático de Vistoria - Defesa Civil de Curitiba`,
              `Local: ${formData.endereco}`,
              `Risco Constatado: ${formData.classificacaoRisco}`,
              `Data do Registro: ${formData.data}`,
              "",
              "A planilha técnica com os dados detalhados está em anexo.",
              "",
              `--${boundary}`,
              `Content-Type: application/vnd.ms-excel; name="${fileName}"`,
              "Content-Transfer-Encoding: base64",
              `Content-Disposition: attachment; filename="${fileName}"`,
              "",
              base64Content,
              `--${boundary}--`
            ];

            const emailRaw = emailParts.join("\r\n");
            const encodedEmail = base64UrlEncode(emailRaw);

            const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${tokenResponse.access_token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ raw: encodedEmail })
            });

            if (response.ok) {
              setGmailStatus('success');
              alert(`✅ Relatório enviado para msb2018msb@gmail.com`);
              setTimeout(() => setGmailStatus('idle'), 3000);
            } else {
              const errData = await response.json();
              console.error("API Gmail Error:", errData);
              throw new Error(errData.error?.message || 'Falha no envio da API');
            }
          } catch (error: any) {
            setGmailStatus('error');
            alert("Erro de envio: " + error.message);
          }
        },
      });
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (e) {
      setGmailStatus('error');
      alert("Erro ao carregar o serviço de autenticação Google.");
    }
  };

  const mapUrl = useMemo(() => {
    if (!formData.endereco || formData.endereco.length < 5) return null;
    return `https://maps.google.com/maps?q=${encodeURIComponent(formData.endereco + ', Curitiba, PR')}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  }, [formData.endereco]);

  const calculoOpcoes = ["Peso", "Unidade", "Litros", "Evento", "Outro"];

  const getRiskColorClasses = (level: RiskLevel, isActive: boolean) => {
    const baseClasses = "border-2 border-black";
    switch (level) {
      case RiskLevel.BAIXO:
        return isActive 
          ? `${baseClasses} bg-green-600 text-white shadow-lg scale-105` 
          : `${baseClasses} bg-white text-green-700 hover:bg-green-50`;
      case RiskLevel.MEDIO:
        return isActive 
          ? `${baseClasses} bg-yellow-400 text-yellow-900 shadow-lg scale-105` 
          : `${baseClasses} bg-white text-yellow-700 hover:bg-yellow-50`;
      case RiskLevel.ALTO:
        return isActive 
          ? `${baseClasses} bg-orange-500 text-white shadow-lg scale-105` 
          : `${baseClasses} bg-white text-orange-700 hover:bg-orange-50`;
      case RiskLevel.IMINENTE:
        return isActive 
          ? `${baseClasses} bg-red-600 text-white shadow-lg scale-105` 
          : `${baseClasses} bg-white text-red-700 hover:bg-red-50`;
      default:
        return '';
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      <div id="vistoria-report" className="w-full bg-white flex flex-col min-h-[297mm]">
        <header className="bg-blue-900 text-white p-6 flex items-center justify-between border-b-4 border-orange-500">
          <div className="flex items-center gap-4">
            <CuritibaLogo />
            <div>
              <h1 className="text-2xl font-black uppercase leading-tight">Defesa Civil</h1>
              <p className="text-[10px] text-blue-200 uppercase tracking-widest font-bold">Prefeitura de Curitiba</p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-sm font-black italic uppercase">Relatório SIDC-M</p>
            <p className="text-[9px] opacity-70 uppercase tracking-tighter">Versão 11.0 • msb2018msb</p>
          </div>
        </header>

        <main className="p-8 space-y-6 flex-1">
          {/* Identificação */}
          <section className="bg-gray-50 p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-base font-black text-blue-900 border-b border-blue-900/10 pb-2 mb-4 uppercase">📍 Identificação do Local</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-500 uppercase">Data da Vistoria</label>
                  <input type="date" value={formData.data} onChange={e => handleInputChange('data', e.target.value)} className="w-full p-2.5 rounded border border-gray-300 bg-white text-black font-semibold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-gray-500 uppercase">Hora do Registro</label>
                  <input type="time" value={formData.hora} onChange={e => handleInputChange('hora', e.target.value)} className="w-full p-2.5 rounded border border-gray-300 bg-white text-black font-semibold text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <VoiceInput label="Endereço Completo" value={formData.endereco} onChange={v => handleInputChange('endereco', v)} required placeholder="Logradouro, número, bairro..." />
              
              <div className="rounded-xl border border-gray-200 overflow-hidden h-[180px] mt-2 shadow-inner bg-gray-100">
                {mapUrl ? (
                  <iframe width="100%" height="100%" frameBorder="0" src={mapUrl} style={{ filter: 'grayscale(0.1)' }} />
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-400 text-[10px] uppercase font-black">Aguardando endereço...</div>
                )}
              </div>
            </div>
          </section>

          {/* Avaliação Técnica */}
          <section className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-base font-black text-blue-900 border-b border-blue-900/10 pb-2 mb-4 uppercase">⚠️ Avaliação da Ocorrência</h2>
            <div className="space-y-6">
              <div>
                <label className="block text-[11px] font-black text-gray-600 uppercase mb-3 tracking-wide">Tipologia da Ocorrência (Seleção Múltipla)</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.values(OccurrenceType).map(t => {
                    const isSelected = formData.tipoOcorrencia.includes(t);
                    return (
                      <button 
                        key={t} 
                        onClick={() => toggleTipologia(t)} 
                        className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                          isSelected 
                          ? 'border-blue-900 bg-blue-50 ring-2 ring-blue-900/10' 
                          : 'border-gray-100 bg-white hover:border-gray-200'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                          isSelected ? 'border-red-600 bg-white' : 'border-gray-300'
                        }`}>
                          {isSelected && <div className="w-3 h-3 rounded-full bg-red-600" />}
                        </div>
                        <span className={`text-[13px] font-black uppercase ${isSelected ? 'text-blue-900' : 'text-gray-500'}`}>{t}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <VoiceInput 
                textArea 
                label="Memorial Descritivo do Risco" 
                value={formData.descricaoRisco} 
                onChange={v => handleInputChange('descricaoRisco', v)} 
                required 
                onAiFormalize={() => handleAiFormalize('descricaoRisco')} 
                isAiLoading={isAiLoading}
                placeholder="Descreva as patologias, riscos e danos observados..."
              />

              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                <label className="block text-[12px] font-black text-gray-700 uppercase mb-4 text-center tracking-widest">Grau de Risco Constatado</label>
                <div className="grid grid-cols-2 gap-4">
                  {Object.values(RiskLevel).map(l => (
                    <button 
                      key={l} 
                      onClick={() => handleInputChange('classificacaoRisco', l)} 
                      className={`p-6 rounded-2xl text-[14px] font-black uppercase transition-all flex items-center justify-center text-center ${getRiskColorClasses(l, formData.classificacaoRisco === l)}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 bg-gray-50/50 p-6 rounded-2xl border border-gray-100">
                <VoiceInput label="Método de Cálculo" value={formData.metodoMedicao} onChange={v => handleInputChange('metodoMedicao', v)} placeholder="Ex: Área Total, Contagem Direta..." />
                <div className="flex flex-wrap gap-2">
                  {calculoOpcoes.map(opt => (
                    <button 
                      key={opt} 
                      onClick={() => handleInputChange('metodoCalculoTipo', opt)}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all border-2 ${
                        formData.metodoCalculoTipo === opt 
                        ? 'bg-blue-900 text-white border-blue-950 shadow-md' 
                        : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <VoiceInput label="Quantitativo" value={formData.quantitativo} onChange={v => handleInputChange('quantitativo', v)} placeholder="Número e unidade..." />
              </div>
            </div>
          </section>

          <section className="bg-blue-50/30 p-6 rounded-2xl border border-blue-100 shadow-sm">
            <h2 className="text-base font-black text-blue-900 border-b border-blue-900/10 pb-2 mb-4 uppercase">👷 Dados do Funcionário da Contratada</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <VoiceInput label="Nome do Funcionário" value={formData.nomeFuncionarioContratada} onChange={v => handleInputChange('nomeFuncionarioContratada', v)} required />
              <VoiceInput label="Função" value={formData.funcaoFuncionarioContratada} onChange={v => handleInputChange('funcaoFuncionarioContratada', v)} required />
              <VoiceInput label="nº da ART" value={formData.artNumeroContratada} onChange={v => handleInputChange('artNumeroContratada', v)} required />
              <VoiceInput label="Vínculo Empregatício" value={formData.vinculoEmpregaticio} onChange={v => handleInputChange('vinculoEmpregaticio', v)} required />
            </div>
          </section>

          <section className="bg-gray-50 p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h2 className="text-base font-black text-blue-900 border-b border-blue-900/10 pb-2 mb-6 uppercase">🎞️ Evidências Fotográficas</h2>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-700 uppercase flex justify-between">Foto Antes <span className="text-[8px] text-red-500 font-bold bg-red-50 px-1 rounded">Obrigatório</span></label>
                <div className="aspect-video bg-white border-2 border-dashed border-gray-300 rounded-2xl overflow-hidden relative flex items-center justify-center hover:border-blue-500 transition-colors">
                  {formData.fotoAntes ? <img src={formData.fotoAntes} className="w-full h-full object-cover" /> : <div className="text-[9px] text-gray-400 font-black uppercase">Anexar Antes</div>}
                  <input type="file" accept="image/*" onChange={e => handleFileUpload('fotoAntes', e)} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-700 uppercase flex justify-between">Foto Depois <span className="text-[8px] text-red-500 font-bold bg-red-50 px-1 rounded">Obrigatório</span></label>
                <div className="aspect-video bg-white border-2 border-dashed border-gray-300 rounded-2xl overflow-hidden relative flex items-center justify-center hover:border-blue-500 transition-colors">
                  {formData.fotoDepois ? <img src={formData.fotoDepois} className="w-full h-full object-cover" /> : <div className="text-[9px] text-gray-400 font-black uppercase">Anexar Depois</div>}
                  <input type="file" accept="image/*" onChange={e => handleFileUpload('fotoDepois', e)} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <label className="text-[10px] font-black text-gray-700 uppercase">Vídeo Ocorrência</label>
              <div className="aspect-video bg-blue-900/5 border-2 border-dashed border-blue-200 rounded-2xl overflow-hidden relative flex items-center justify-center shadow-inner">
                {formData.videoOcorrencia ? (
                  <video src={formData.videoOcorrencia} className="w-full h-full object-contain bg-black" controls />
                ) : (
                  <div className="text-[10px] text-blue-400 font-black uppercase">Anexar .MP4 da Ocorrência</div>
                )}
                {!formData.videoOcorrencia && (
                  <input type="file" accept="video/*" onChange={e => handleFileUpload('videoOcorrencia', e)} className="absolute inset-0 opacity-0 cursor-pointer" />
                )}
              </div>
            </div>
          </section>

          <section className="break-inside-avoid pb-4">
            <h2 className="text-base font-black text-blue-900 border-b border-blue-900/10 pb-2 mb-4 uppercase">✍️ Validação e Fé Pública</h2>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <VoiceInput label="Fiscal Responsável" value={formData.nomeLegivelFiscal} onChange={v => handleInputChange('nomeLegivelFiscal', v)} required />
                <VoiceInput label="Matrícula" value={formData.matriculaFiscal} onChange={v => handleInputChange('matriculaFiscal', v)} required />
              </div>
              <div className="flex flex-col">
                <label className="text-[10px] font-black text-gray-500 uppercase mb-2">Assinatura Digital</label>
                {formData.assinaturaFiscal ? (
                  <div className="border border-gray-200 rounded-2xl p-4 bg-white flex flex-col items-center">
                    <img src={formData.assinaturaFiscal} className="max-h-24" />
                    <button onClick={() => handleInputChange('assinaturaFiscal', '')} className="text-[8px] text-red-600 mt-2 font-black uppercase hover:underline">Refazer</button>
                  </div>
                ) : (
                  <SignaturePad onSave={b => handleInputChange('assinaturaFiscal', b)} onClear={() => handleInputChange('assinaturaFiscal', '')} />
                )}
              </div>
            </div>
          </section>
        </main>
        
        <footer className="p-8 border-t bg-gray-50 text-center">
          <p className="text-[10px] font-black uppercase text-blue-900 tracking-tighter">Prefeitura Municipal de Curitiba • Defesa Civil • Sistema de Vistoria Digital</p>
        </footer>
      </div>

      {/* Controles do App - BOTÕES REPOSICIONADOS */}
      <div className="w-full max-w-[850px] px-4 pb-20 mt-8 space-y-4 print:hidden">
        {/* Botão ENVIAR GMAIL agora como destaque principal */}
        <button 
          onClick={sendGmail} 
          disabled={gmailStatus === 'auth' || gmailStatus === 'sending'} 
          className={`w-full py-6 rounded-3xl font-black text-xl shadow-2xl transition active:scale-[0.98] flex items-center justify-center gap-4 border-b-4 ${
            gmailStatus === 'success' 
            ? 'bg-blue-500 text-white border-blue-700' 
            : 'bg-blue-900 text-white border-blue-950 hover:bg-blue-800'
          }`}
        >
          {gmailStatus === 'idle' && "ENVIAR GMAIL (msb2018msb@gmail.com)"}
          {gmailStatus === 'auth' && "Autenticando..."}
          {gmailStatus === 'sending' && "Enviando Planilha..."}
          {gmailStatus === 'success' && "✅ RELATÓRIO ENVIADO!"}
          {gmailStatus === 'error' && "ERRO NO ENVIO"}
          <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>
        </button>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button onClick={exportExcel} className="py-5 bg-green-600 text-white rounded-3xl font-black text-lg shadow-xl hover:bg-green-700 transition flex items-center justify-center gap-4 uppercase border-b-4 border-green-800">
            Planilha Local (.XLS)
          </button>
          
          {/* Botão GERAR PDF movido para a grade secundária */}
          <button 
            onClick={exportPdf} 
            disabled={isExporting} 
            className="py-5 bg-white border-2 border-gray-200 text-gray-700 rounded-3xl font-black text-lg shadow-xl hover:bg-gray-50 transition flex items-center justify-center gap-4 uppercase"
          >
            {isExporting ? "Gerando..." : "Gerar PDF Oficial"}
          </button>
        </div>

        <button onClick={() => confirm("Deseja apagar os dados atuais?") && localStorage.removeItem(STORAGE_KEY)} className="w-full py-2 text-white/30 text-[9px] font-black uppercase tracking-widest hover:text-white transition">Limpar Rascunho</button>
      </div>
    </div>
  );
};

export default App;
