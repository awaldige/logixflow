
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Navigation,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Route,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
} from 'lucide-react'
import { useAuth } from '@/app/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface Viagem {
  id: number
  origem: string
  destino: string
  veiculo_id: number | null
  motorista_id: number | null
  data_saida: string
  data_retorno: string | null
  status: string
  km_inicial: number
  km_final: number | null
  motoristas: { nome: string } | { nome: string }[] | null
  veiculos:
    | { placa: string; modelo: string }
    | { placa: string; modelo: string }[]
    | null
}

interface Veiculo {
  id: number
  placa: string
  modelo: string
  km_atual: number | null
  status: string | null
}

interface Motorista {
  id: number
  nome: string
  status: string | null
}

interface FormViagem {
  origem: string
  destino: string
  veiculo_id: string
  motorista_id: string
  km_inicial: string
}

const FORM_INICIAL: FormViagem = {
  origem: '',
  destino: '',
  veiculo_id: '',
  motorista_id: '',
  km_inicial: '',
}

const inputClass =
  'w-full rounded-xl border border-[#263449] bg-[#0b1120] px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10'

const labelClass =
  'mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400'

function normalizeStatus(status: string | null | undefined) {
  return (status ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')
    .toUpperCase()
}

export default function Viagens() {
  const { isAdmin } = useAuth()

  const [viagens, setViagens] = useState<Viagem[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [motoristas, setMotoristas] = useState<Motorista[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Viagem | null>(null)
  const [form, setForm] = useState<FormViagem>(FORM_INICIAL)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')

  const [finishing, setFinishing] = useState<Viagem | null>(null)
  const [kmFinal, setKmFinal] = useState('')
  const [savingFinish, setSavingFinish] = useState(false)

  const isFetchingRef = useRef(false)
  const isMountedRef = useRef(false)

  const fetchData = useCallback(async () => {
    if (isFetchingRef.current) return

    isFetchingRef.current = true

    try {
      const [viagensResult, veiculosResult, motoristasResult] =
        await Promise.all([
          supabase
            .from('viagens')
            .select(`
              id,
              origem,
              destino,
              veiculo_id,
              motorista_id,
              data_saida,
              data_retorno,
              status,
              km_inicial,
              km_final,
              motoristas ( nome ),
              veiculos ( placa, modelo )
            `)
            .order('data_saida', { ascending: false }),

          supabase
            .from('veiculos')
            .select('id, placa, modelo, km_atual, status')
            .order('placa'),

          supabase
            .from('motoristas')
            .select('id, nome, status')
            .order('nome'),
        ])

      if (viagensResult.error) throw viagensResult.error
      if (veiculosResult.error) throw veiculosResult.error
      if (motoristasResult.error) throw motoristasResult.error

      if (isMountedRef.current) {
        setViagens((viagensResult.data as unknown as Viagem[]) ?? [])
        setVeiculos((veiculosResult.data as Veiculo[]) ?? [])
        setMotoristas((motoristasResult.data as Motorista[]) ?? [])
        setErrorMessage('')
      }
    } catch (error: unknown) {
      console.error('Erro ao buscar viagens:', error)

      if (isMountedRef.current) {
        setErrorMessage(
          'Não foi possível carregar as viagens e os dados relacionados.'
        )
      }
    } finally {
      isFetchingRef.current = false

      if (isMountedRef.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    isMountedRef.current = true

    const timeoutId = window.setTimeout(() => {
      void fetchData()
    }, 0)

    const channel = supabase
      .channel('viagens_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'viagens',
        },
        () => {
          void fetchData()
        }
      )
      .subscribe()

    return () => {
      isMountedRef.current = false
      window.clearTimeout(timeoutId)
      void supabase.removeChannel(channel)
    }
  }, [fetchData])

  function handleRefresh() {
    if (loading || refreshing || isFetchingRef.current) return

    setRefreshing(true)
    void fetchData()
  }

  const getStatusStyle = (status: string) => {
    switch (normalizeStatus(status)) {
      case 'EM_ANDAMENTO':
        return 'border border-amber-500/20 bg-amber-500/10 text-amber-400'

      case 'CONCLUIDA':
      case 'CONCLUIDO':
      case 'FINALIZADA':
        return 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400'

      case 'CANCELADA':
      case 'CANCELADO':
        return 'border border-red-500/20 bg-red-500/10 text-red-400'

      default:
        return 'border border-[#334155] bg-[#172235] text-slate-400'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (normalizeStatus(status)) {
      case 'EM_ANDAMENTO':
        return 'Em andamento'

      case 'CONCLUIDA':
      case 'CONCLUIDO':
      case 'FINALIZADA':
        return 'Concluída'

      case 'CANCELADA':
      case 'CANCELADO':
        return 'Cancelada'

      default:
        return status || 'Não informado'
    }
  }

  const isViagemEmAndamento = (viagem: Viagem) =>
    normalizeStatus(viagem.status) === 'EM_ANDAMENTO'

  const isViagemConcluida = (viagem: Viagem) => {
    const status = normalizeStatus(viagem.status)

    return (
      status === 'CONCLUIDA' ||
      status === 'CONCLUIDO' ||
      status === 'FINALIZADA'
    )
  }

  const totalEmAndamento = viagens.filter(isViagemEmAndamento).length
  const totalConcluidas = viagens.filter(isViagemConcluida).length

  const totalCanceladas = viagens.filter((viagem) => {
    const status = normalizeStatus(viagem.status)

    return status === 'CANCELADA' || status === 'CANCELADO'
  }).length

  function getMotoristaNome(viagem: Viagem) {
    if (!viagem.motoristas) return 'Não informado'

    if (Array.isArray(viagem.motoristas)) {
      return viagem.motoristas[0]?.nome || 'Não informado'
    }

    return viagem.motoristas.nome || 'Não informado'
  }

  function getVeiculoTexto(viagem: Viagem) {
    if (!viagem.veiculos) return 'Não informado'

    if (Array.isArray(viagem.veiculos)) {
      const veiculo = viagem.veiculos[0]

      return veiculo
        ? `${veiculo.placa} - ${veiculo.modelo}`
        : 'Não informado'
    }

    return `${viagem.veiculos.placa} - ${viagem.veiculos.modelo}`
  }

  function formatarData(dataStr: string | null) {
    if (!dataStr) return 'Não cadastrada'

    const apenasData = dataStr.includes('T')
      ? dataStr.split('T')[0]
      : dataStr.trim().split(' ')[0]

    const partes = apenasData.split('-')

    if (
      partes.length === 3 &&
      partes[0].length === 4 &&
      partes[1].length === 2 &&
      partes[2].length === 2
    ) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`
    }

    const data = new Date(dataStr)

    if (Number.isNaN(data.getTime())) return 'Data inválida'

    return data.toLocaleDateString('pt-BR')
  }

  function formatarKm(valor: number | null) {
    if (valor === null || valor === undefined) return 'Não informado'

    const numero = Number(valor)

    if (!Number.isFinite(numero)) return 'Não informado'

    return `${numero.toLocaleString('pt-BR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })} km`
  }

  function abrirNovaViagem() {
    if (!isAdmin) return

    setEditing(null)
    setForm(FORM_INICIAL)
    setActionError('')
    setModalOpen(true)
  }

  function abrirEdicao(viagem: Viagem) {
    if (!isAdmin || !isViagemEmAndamento(viagem)) return

    setEditing(viagem)

    setForm({
      origem: viagem.origem,
      destino: viagem.destino,
      veiculo_id: String(viagem.veiculo_id ?? ''),
      motorista_id: String(viagem.motorista_id ?? ''),
      km_inicial: String(viagem.km_inicial ?? ''),
    })

    setActionError('')
    setModalOpen(true)
  }

  function fecharModalViagem() {
    if (saving) return

    setModalOpen(false)
    setEditing(null)
    setForm(FORM_INICIAL)
    setActionError('')
  }

  function fecharModalConclusao() {
    if (savingFinish) return

    setFinishing(null)
    setKmFinal('')
    setActionError('')
  }

  async function salvarViagem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isAdmin || saving) return

    const origem = form.origem.trim()
    const destino = form.destino.trim()

    if (!origem || !destino) {
      setActionError('Informe a origem e o destino.')
      return
    }

    if (editing) {
      if (!isViagemEmAndamento(editing)) {
        setActionError('Somente viagens em andamento podem ser editadas.')
        return
      }

      setSaving(true)
      setActionError('')

      try {
        const { error } = await supabase
          .from('viagens')
          .update({ origem, destino })
          .eq('id', editing.id)
          .eq('status', editing.status)

        if (error) throw error

        setModalOpen(false)
        setEditing(null)
        setForm(FORM_INICIAL)

        await fetchData()
      } catch (error: unknown) {
        console.error('Erro ao editar viagem:', error)

        setActionError(
          'Não foi possível editar a viagem. Verifique as permissões do administrador.'
        )
      } finally {
        setSaving(false)
      }

      return
    }

    const veiculoId = Number(form.veiculo_id)
    const motoristaId = Number(form.motorista_id)
    const kmInicial = Number(form.km_inicial)

    if (!veiculoId || !motoristaId || form.km_inicial.trim() === '') {
      setActionError(
        'Selecione um veículo, um motorista e informe o KM inicial.'
      )
      return
    }

    if (!Number.isFinite(kmInicial) || kmInicial < 0) {
      setActionError('Informe uma quilometragem inicial válida.')
      return
    }

    const veiculo = veiculos.find((item) => item.id === veiculoId)
    const motorista = motoristas.find((item) => item.id === motoristaId)

    if (!veiculo || !motorista) {
      setActionError('Veículo ou motorista não encontrado.')
      return
    }

    const statusVeiculo = normalizeStatus(veiculo.status)
    const veiculoElegivel =
      statusVeiculo === 'DISPONIVEL' || statusVeiculo === 'ATIVO'

    if (!veiculoElegivel) {
      setActionError('O veículo selecionado não está disponível.')
      return
    }

    if (normalizeStatus(motorista.status) !== 'ATIVO') {
      setActionError('O motorista selecionado não está disponível.')
      return
    }

    if (
      veiculo.km_atual !== null &&
      kmInicial < Number(veiculo.km_atual)
    ) {
      setActionError(
        `O KM inicial não pode ser inferior ao KM atual do veículo (${formatarKm(Number(veiculo.km_atual))}).`
      )
      return
    }

    setSaving(true)
    setActionError('')

    try {
      const { error } = await supabase.from('viagens').insert({
        origem,
        destino,
        veiculo_id: veiculoId,
        motorista_id: motoristaId,
        km_inicial: kmInicial,
        status: 'EM_ANDAMENTO',
      })

      if (error) throw error

      setModalOpen(false)
      setForm(FORM_INICIAL)

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao cadastrar viagem:', error)

      setActionError(
        'Não foi possível cadastrar a viagem. Verifique as permissões e a disponibilidade dos recursos.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function concluirViagem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isAdmin || !finishing || savingFinish) return

    const valorKm = Number(kmFinal)

    if (
      kmFinal.trim() === '' ||
      !Number.isFinite(valorKm) ||
      valorKm < 0
    ) {
      setActionError('Informe uma quilometragem final válida.')
      return
    }

    if (valorKm < Number(finishing.km_inicial)) {
      setActionError('O KM final não pode ser inferior ao KM inicial.')
      return
    }

    setSavingFinish(true)
    setActionError('')

    try {
      const { data, error } = await supabase
        .from('viagens')
        .update({
          km_final: valorKm,
          status: 'CONCLUIDA',
          data_retorno: new Date().toISOString(),
        })
        .eq('id', finishing.id)
        .eq('status', finishing.status)
        .select('id')

      if (error) throw error

      if (!data || data.length === 0) {
        throw new Error(
          'A viagem não foi atualizada. Verifique se ela continua em andamento.'
        )
      }

      setFinishing(null)
      setKmFinal('')
      setActionError('')

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao concluir viagem:', error)

      setActionError(
        'Não foi possível concluir a viagem. Verifique as permissões e tente novamente.'
      )
    } finally {
      setSavingFinish(false)
    }
  }

  async function excluirViagem(viagem: Viagem) {
    if (!isAdmin) return

    if (!isViagemConcluida(viagem)) {
      window.alert(
        'Somente viagens concluídas podem ser excluídas. Viagens em andamento precisam ser finalizadas para preservar a integridade da frota.'
      )
      return
    }

    const { count, error: consultaError } = await supabase
      .from('abastecimentos')
      .select('id', { count: 'exact', head: true })
      .eq('viagem_id', viagem.id)

    if (consultaError) {
      window.alert('Não foi possível verificar os abastecimentos vinculados.')
      return
    }

    if ((count ?? 0) > 0) {
      window.alert(
        'Esta viagem possui abastecimentos vinculados e não pode ser excluída. O histórico precisa ser preservado.'
      )
      return
    }

    const confirmar = window.confirm(
      `Deseja realmente excluir a viagem #${viagem.id}? Esta ação não poderá ser desfeita.`
    )

    if (!confirmar) return

    try {
      const { data, error } = await supabase
        .from('viagens')
        .delete()
        .eq('id', viagem.id)
        .eq('status', viagem.status)
        .select('id')

      if (error) throw error

      if (!data || data.length === 0) {
        throw new Error('Nenhum registro foi excluído.')
      }

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao excluir viagem:', error)

      window.alert(
        'Não foi possível excluir a viagem. Verifique as permissões e os vínculos existentes.'
      )
    }
  }

  const veiculosDisponiveis = veiculos.filter((veiculo) => {
    const status = normalizeStatus(veiculo.status)

    return (
      (status === 'DISPONIVEL' || status === 'ATIVO') &&
      veiculo.id !== editing?.veiculo_id
    )
  })

  const motoristasDisponiveis = motoristas.filter(
    (motorista) =>
      normalizeStatus(motorista.status) === 'ATIVO' &&
      motorista.id !== editing?.motorista_id
  )

  const indicadores = [
    {
      label: 'Total de viagens',
      value: viagens.length,
      description: 'Registros cadastrados',
      icon: Route,
      iconBg: 'border-blue-500/20 bg-blue-500/10',
      iconColor: 'text-blue-400',
    },
    {
      label: 'Em andamento',
      value: totalEmAndamento,
      description: 'Viagens em operação',
      icon: Clock,
      iconBg: 'border-amber-500/20 bg-amber-500/10',
      iconColor: 'text-amber-400',
    },
    {
      label: 'Concluídas',
      value: totalConcluidas,
      description: 'Viagens finalizadas',
      icon: CheckCircle,
      iconBg: 'border-emerald-500/20 bg-emerald-500/10',
      iconColor: 'text-emerald-400',
    },
    {
      label: 'Canceladas',
      value: totalCanceladas,
      description: 'Registros cancelados',
      icon: XCircle,
      iconBg: 'border-red-500/20 bg-red-500/10',
      iconColor: 'text-red-400',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-7 text-slate-100">
      {/* CABEÇALHO */}

      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <Route size={14} />
            Gestão operacional
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Viagens
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Gerenciamento e acompanhamento das viagens da frota.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
            <ShieldCheck size={16} className="text-emerald-400" />

            <span className="text-xs font-bold text-emerald-400">
              {isAdmin ? 'Administrador' : 'Visitante · Consulta'}
            </span>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={abrirNovaViagem}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-[#07130f] shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-400"
            >
              <Plus size={17} />
              Nova viagem
            </button>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#263449] bg-[#172235] px-4 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-600 hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? 'animate-spin' : ''}
            />
            Atualizar
          </button>
        </div>
      </div>

      {/* AVISO DA PLATAFORMA */}

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] p-4">
        <ShieldCheck
          size={19}
          className="mt-0.5 shrink-0 text-emerald-400"
        />

        <div>
          <p className="text-sm font-semibold text-emerald-300">
            Plataforma demonstrativa
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Visitantes podem consultar os registros. Operações de cadastro,
            edição e conclusão são reservadas ao administrador autenticado.
          </p>
        </div>
      </div>

      {/* INDICADORES */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map((item) => {
          const Icon = item.icon

          return (
            <div
              key={item.label}
              className="flex items-center gap-4 rounded-2xl border border-[#263449] bg-[#111827] p-5 shadow-lg shadow-black/5 transition hover:border-slate-600"
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${item.iconBg}`}
              >
                <Icon size={22} className={item.iconColor} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {item.label}
                </p>

                <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                  {loading ? '—' : item.value}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {item.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* CARREGAMENTO */}

      {loading && (
        <div className="animate-pulse rounded-2xl border border-[#263449] bg-[#111827] p-12 text-center">
          <RefreshCw
            size={25}
            className="mx-auto mb-3 animate-spin text-emerald-500"
          />
          <p className="text-sm text-slate-400">
            Carregando viagens...
          </p>
        </div>
      )}

      {/* ERRO */}

      {!loading && errorMessage && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
          <p className="text-sm font-semibold text-red-400">
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="mt-4 rounded-xl border border-[#334155] bg-[#172235] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1e293b] disabled:opacity-50"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* LISTAGEM DE VIAGENS */}

      {!loading && !errorMessage && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {viagens.map((viagem) => (
            <div
              key={viagem.id}
              className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#263449] bg-[#111827] p-5 shadow-lg shadow-black/5 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-500/25 hover:shadow-xl hover:shadow-black/10"
            >
              <div>
                <div className="mb-5 flex items-center justify-between gap-2 border-b border-[#263449] pb-4">
                  <span className="text-sm font-bold text-slate-400">
                    Viagem #{viagem.id}
                  </span>

                  <span
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${getStatusStyle(viagem.status)}`}
                  >
                    {getStatusLabel(viagem.status)}
                  </span>
                </div>

                {/* ROTA */}

                <div className="mb-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">
                      <Navigation size={15} className="text-blue-400" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Origem
                      </p>

                      <p className="mt-1 break-words text-sm font-semibold text-white">
                        {viagem.origem}
                      </p>
                    </div>
                  </div>

                  <div className="ml-4 h-3 border-l border-dashed border-[#334155]" />

                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10">
                      <MapPin size={15} className="text-red-400" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Destino
                      </p>

                      <p className="mt-1 break-words text-sm font-semibold text-white">
                        {viagem.destino}
                      </p>
                    </div>
                  </div>
                </div>

                {/* DETALHES */}

                <div className="space-y-3 rounded-xl border border-[#263449]/70 bg-[#0b1120]/60 p-4 text-xs">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Motorista</span>
                    <span className="text-right font-semibold text-slate-200">
                      {getMotoristaNome(viagem)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Veículo</span>
                    <span className="text-right font-semibold text-slate-200">
                      {getVeiculoTexto(viagem)}
                    </span>
                  </div>

                  <div className="border-t border-[#263449] pt-3" />

                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">KM inicial</span>
                    <span className="font-mono text-slate-200">
                      {formatarKm(viagem.km_inicial)}
                    </span>
                  </div>

                  {viagem.km_final !== null && (
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">KM final</span>
                      <span className="font-mono font-semibold text-emerald-400">
                        {formatarKm(viagem.km_final)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Saída</span>
                    <span className="font-mono text-slate-200">
                      {formatarData(viagem.data_saida)}
                    </span>
                  </div>

                  {viagem.data_retorno && (
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Retorno</span>
                      <span className="font-mono text-slate-200">
                        {formatarData(viagem.data_retorno)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* AÇÕES */}

              {isAdmin && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-[#263449] pt-4">
                  {isViagemEmAndamento(viagem) && (
                    <>
                      <button
                        type="button"
                        onClick={() => abrirEdicao(viagem)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#334155] bg-[#172235] px-3 py-2.5 text-xs font-bold text-slate-300 transition hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-300"
                      >
                        <Pencil size={14} />
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFinishing(viagem)
                          setKmFinal('')
                          setActionError('')
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 py-2.5 text-xs font-bold text-[#07130f] transition hover:bg-emerald-400"
                      >
                        <CheckCircle size={14} />
                        Concluir
                      </button>
                    </>
                  )}

                  {isViagemConcluida(viagem) && (
                    <button
                      type="button"
                      onClick={() => void excluirViagem(viagem)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2.5 text-xs font-bold text-red-400 transition hover:bg-red-500/10"
                    >
                      <Trash2 size={14} />
                      Excluir registro
                    </button>
                  )}
                </div>
              )}

              {!isAdmin && (
                <div className="mt-5 flex items-center justify-center gap-2 border-t border-[#263449] pt-4 text-slate-500">
                  <ShieldCheck size={14} />

                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Registro para consulta
                  </span>
                </div>
              )}
            </div>
          ))}

          {viagens.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-[#334155] bg-[#111827]/50 p-12 text-center">
              <Route
                size={34}
                className="mx-auto mb-3 text-slate-600"
              />

              <p className="font-semibold text-slate-300">
                Nenhuma viagem cadastrada
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Não existem registros disponíveis.
              </p>
            </div>
          )}
        </div>
      )}

      {/* MODAL DE CADASTRO E EDIÇÃO */}

      {modalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#334155] bg-[#111827] p-5 shadow-2xl shadow-black/40 sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                  <Route size={14} />
                  Gestão de viagens
                </div>

                <h3 className="text-xl font-bold text-white sm:text-2xl">
                  {editing ? 'Editar viagem' : 'Nova viagem'}
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  {editing
                    ? 'Atualize os dados da rota.'
                    : 'Informe os dados da nova viagem.'}
                </p>
              </div>

              <button
                type="button"
                onClick={fecharModalViagem}
                disabled={saving}
                aria-label="Fechar formulário"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-[#1e293b] hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={salvarViagem} className="space-y-5">
              <div>
                <label className={labelClass}>
                  Origem
                </label>

                <input
                  required
                  maxLength={150}
                  value={form.origem}
                  onChange={(event) =>
                    setForm({ ...form, origem: event.target.value })
                  }
                  className={inputClass}
                  placeholder="Local de saída"
                />
              </div>

              <div>
                <label className={labelClass}>
                  Destino
                </label>

                <input
                  required
                  maxLength={150}
                  value={form.destino}
                  onChange={(event) =>
                    setForm({ ...form, destino: event.target.value })
                  }
                  className={inputClass}
                  placeholder="Destino da viagem"
                />
              </div>

              {!editing && (
                <>
                  <div>
                    <label className={labelClass}>
                      Veículo disponível
                    </label>

                    <select
                      required
                      value={form.veiculo_id}
                      onChange={(event) => {
                        const selecionado = veiculos.find(
                          (item) => item.id === Number(event.target.value)
                        )

                        setForm({
                          ...form,
                          veiculo_id: event.target.value,
                          km_inicial:
                            selecionado?.km_atual !== null &&
                            selecionado?.km_atual !== undefined
                              ? String(selecionado.km_atual)
                              : form.km_inicial,
                        })
                      }}
                      className={inputClass}
                    >
                      <option value="">Selecione um veículo</option>

                      {veiculosDisponiveis.map((veiculo) => (
                        <option key={veiculo.id} value={veiculo.id}>
                          {veiculo.placa} — {veiculo.modelo}
                        </option>
                      ))}
                    </select>

                    {veiculosDisponiveis.length === 0 && (
                      <p className="mt-2 text-xs text-amber-400">
                        Nenhum veículo disponível.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>
                      Motorista disponível
                    </label>

                    <select
                      required
                      value={form.motorista_id}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          motorista_id: event.target.value,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="">Selecione um motorista</option>

                      {motoristasDisponiveis.map((motorista) => (
                        <option key={motorista.id} value={motorista.id}>
                          {motorista.nome}
                        </option>
                      ))}
                    </select>

                    {motoristasDisponiveis.length === 0 && (
                      <p className="mt-2 text-xs text-amber-400">
                        Nenhum motorista disponível.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>
                      KM inicial
                    </label>

                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.km_inicial}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          km_inicial: event.target.value,
                        })
                      }
                      className={inputClass}
                      placeholder="Quilometragem atual"
                    />
                  </div>
                </>
              )}

              {editing && (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-relaxed text-amber-300">
                  Veículo, motorista, quilometragem inicial, quilometragem
                  final e datas permanecem preservados. Somente origem e
                  destino serão alterados.
                </div>
              )}

              {actionError && (
                <p className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-300">
                  {actionError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#263449] pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={fecharModalViagem}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-[#334155] bg-[#172235] py-3 text-sm font-semibold text-slate-300 transition hover:bg-[#1e293b] disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-[#07130f] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Salvando...' : 'Salvar viagem'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONCLUSÃO */}

      {finishing && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto w-full max-w-md rounded-2xl border border-[#334155] bg-[#111827] p-5 shadow-2xl shadow-black/40 sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                  <CheckCircle size={14} />
                  Finalização
                </div>

                <h3 className="text-xl font-bold text-white">
                  Concluir viagem
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  Registro #{finishing.id}
                </p>
              </div>

              <button
                type="button"
                onClick={fecharModalConclusao}
                disabled={savingFinish}
                aria-label="Fechar conclusão"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-[#1e293b] hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={concluirViagem} className="space-y-5">
              <div className="space-y-3 rounded-xl border border-[#263449] bg-[#0b1120]/70 p-4 text-sm">
                <p className="text-slate-400">
                  Origem:{' '}
                  <strong className="text-white">
                    {finishing.origem}
                  </strong>
                </p>

                <p className="text-slate-400">
                  Destino:{' '}
                  <strong className="text-white">
                    {finishing.destino}
                  </strong>
                </p>

                <div className="border-t border-[#263449]" />

                <p className="text-slate-400">
                  KM inicial:{' '}
                  <strong className="font-mono text-white">
                    {formatarKm(finishing.km_inicial)}
                  </strong>
                </p>
              </div>

              <div>
                <label className={labelClass}>
                  Quilometragem final
                </label>

                <input
                  required
                  type="number"
                  min={finishing.km_inicial}
                  step="0.01"
                  value={kmFinal}
                  onChange={(event) => setKmFinal(event.target.value)}
                  className={inputClass}
                  placeholder="Informe o KM do retorno"
                />
              </div>

              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs leading-relaxed text-emerald-300">
                Informe manualmente o KM registrado no retorno. Ao concluir,
                o sistema registrará a data de retorno e acionará a regra
                existente do banco para atualizar o KM e liberar o veículo
                e o motorista.
              </div>

              {actionError && (
                <p className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-300">
                  {actionError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#263449] pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={fecharModalConclusao}
                  disabled={savingFinish}
                  className="flex-1 rounded-xl border border-[#334155] bg-[#172235] py-3 text-sm font-semibold text-slate-300 transition hover:bg-[#1e293b] disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={savingFinish}
                  className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-bold text-[#07130f] transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingFinish
                    ? 'Concluindo...'
                    : 'Confirmar conclusão'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
