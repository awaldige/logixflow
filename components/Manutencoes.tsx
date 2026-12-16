
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Wrench,
  Calendar,
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Car
} from 'lucide-react'
import { useAuth } from '@/app/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

interface VeiculoRelacionado {
  placa: string
  modelo: string
}

interface Veiculo {
  id: number
  placa: string
  modelo: string
}

interface Manutencao {
  id: number
  veiculo_id: number
  descricao: string
  data_manutencao: string
  custo: number
  oficina: string | null
  status: string | null
  veiculos: VeiculoRelacionado | VeiculoRelacionado[] | null
}

interface FormManutencao {
  veiculo_id: string
  descricao: string
  data_manutencao: string
  custo: string
  oficina: string
  status: string
}

const FORM_INICIAL: FormManutencao = {
  veiculo_id: '',
  descricao: '',
  data_manutencao: new Date().toLocaleDateString('en-CA'),
  custo: '0',
  oficina: '',
  status: 'PENDENTE'
}

function normalizeStatus(status: string | null | undefined): string {
  return (status || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/_/g, ' ')
}

function getStatusStyle(status: string | null | undefined) {
  switch (normalizeStatus(status)) {
    case 'concluida':
      return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
    case 'pendente':
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
    case 'em andamento':
      return 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
    default:
      return 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
  }
}

function getStatusLabel(status: string | null | undefined): string {
  switch (normalizeStatus(status)) {
    case 'concluida':
      return 'Concluída'
    case 'pendente':
      return 'Pendente'
    case 'em andamento':
      return 'Em andamento'
    default:
      return status?.trim() || 'Não informado'
  }
}

function getStatusBanco(status: string): string {
  switch (normalizeStatus(status)) {
    case 'concluida':
      return 'CONCLUIDA'
    case 'em andamento':
      return 'EM_ANDAMENTO'
    default:
      return 'PENDENTE'
  }
}

function formatarData(dataStr: string | null | undefined): string {
  if (!dataStr) return 'Não informada'

  const partes = dataStr.substring(0, 10).split('-')

  return partes.length === 3
    ? `${partes[2]}/${partes[1]}/${partes[0]}`
    : dataStr
}

function formatarMoeda(valor: number | null | undefined): string {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

function getVeiculoTexto(manutencao: Manutencao): string {
  if (!manutencao.veiculos) {
    return `Veículo #${manutencao.veiculo_id}`
  }

  const veiculo = Array.isArray(manutencao.veiculos)
    ? manutencao.veiculos[0]
    : manutencao.veiculos

  if (!veiculo) {
    return `Veículo #${manutencao.veiculo_id}`
  }

  return `${veiculo.modelo} (${veiculo.placa})`
}

function getErroMensagem(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Não foi possível concluir a operação.'
}

const inputClass =
  'w-full bg-[#0b1120] border border-[#263449] rounded-xl p-3 text-sm text-slate-100 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 placeholder:text-slate-600'

const labelClass =
  'block text-xs font-bold text-slate-400 mb-2'

export default function Manutencoes() {
  const { isAdmin } = useAuth()

  const [manutencoes, setManutencoes] = useState<Manutencao[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const [errorMessage, setErrorMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Manutencao | null>(null)
  const [form, setForm] = useState<FormManutencao>(FORM_INICIAL)

  const isFetchingRef = useRef(false)
  const isMountedRef = useRef(false)

  const fetchData = useCallback(async (manualRefresh = false) => {
    if (isFetchingRef.current) return

    isFetchingRef.current = true

    if (isMountedRef.current) {
      if (manualRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
    }

    try {
      const [manutencoesResult, veiculosResult] = await Promise.all([
        supabase
          .from('manutencoes')
          .select(`
            id,
            veiculo_id,
            descricao,
            data_manutencao,
            custo,
            oficina,
            status,
            veiculos (
              placa,
              modelo
            )
          `)
          .order('data_manutencao', { ascending: false }),

        supabase
          .from('veiculos')
          .select('id, placa, modelo')
          .order('placa', { ascending: true })
      ])

      if (manutencoesResult.error) throw manutencoesResult.error
      if (veiculosResult.error) throw veiculosResult.error

      if (isMountedRef.current) {
        setManutencoes(
          (manutencoesResult.data || []) as unknown as Manutencao[]
        )
        setVeiculos((veiculosResult.data || []) as Veiculo[])
        setErrorMessage('')
      }
    } catch (error: unknown) {
      console.error('Erro ao buscar manutenções:', error)

      if (isMountedRef.current) {
        setErrorMessage(getErroMensagem(error))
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
      .channel('manutencoes_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'manutencoes'
        },
        () => {
          void fetchData(true)
        }
      )
      .subscribe()

    return () => {
      isMountedRef.current = false
      window.clearTimeout(timeoutId)
      void supabase.removeChannel(channel)
    }
  }, [fetchData])

  const abrirNovo = () => {
    if (!isAdmin) return

    setEditing(null)
    setForm({
      ...FORM_INICIAL,
      data_manutencao: new Date().toLocaleDateString('en-CA')
    })
    setActionError('')
    setSuccessMessage('')
    setModalOpen(true)
  }

  const abrirEdicao = (manutencao: Manutencao) => {
    if (!isAdmin) return

    setEditing(manutencao)
    setForm({
      veiculo_id: String(manutencao.veiculo_id),
      descricao: manutencao.descricao || '',
      data_manutencao: manutencao.data_manutencao?.substring(0, 10) || '',
      custo: String(manutencao.custo ?? 0),
      oficina: manutencao.oficina || '',
      status: getStatusBanco(manutencao.status || 'PENDENTE')
    })
    setActionError('')
    setSuccessMessage('')
    setModalOpen(true)
  }

  const fecharModal = () => {
    if (saving) return

    setModalOpen(false)
    setEditing(null)
    setForm(FORM_INICIAL)
    setActionError('')
  }

  const salvarManutencao = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!isAdmin || saving) return

    if (!form.veiculo_id || !form.descricao.trim()) {
      setActionError('Selecione um veículo e informe a descrição.')
      return
    }

    const custo = Number(form.custo.replace(',', '.'))

    if (!Number.isFinite(custo) || custo < 0) {
      setActionError('Informe um custo válido, igual ou maior que zero.')
      return
    }

    setSaving(true)
    setActionError('')

    try {
      const dados = {
        veiculo_id: Number(form.veiculo_id),
        descricao: form.descricao.trim(),
        data_manutencao: form.data_manutencao || null,
        custo,
        oficina: form.oficina.trim() || null,
        status: getStatusBanco(form.status)
      }

      if (editing) {
        const { data, error } = await supabase
          .from('manutencoes')
          .update(dados)
          .eq('id', editing.id)
          .select('id')
          .maybeSingle()

        if (error) throw error
        if (!data) {
          throw new Error(
            'Nenhum registro foi atualizado. Verifique as permissões e tente novamente.'
          )
        }

        setSuccessMessage('Manutenção atualizada com sucesso.')
      } else {
        const { error } = await supabase
          .from('manutencoes')
          .insert(dados)

        if (error) throw error

        setSuccessMessage('Manutenção cadastrada com sucesso.')
      }

      setModalOpen(false)
      setEditing(null)
      setForm(FORM_INICIAL)

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao salvar manutenção:', error)
      setActionError(getErroMensagem(error))
    } finally {
      if (isMountedRef.current) {
        setSaving(false)
      }
    }
  }

  const excluirManutencao = async (manutencao: Manutencao) => {
    if (!isAdmin || deletingId !== null) return

    const confirmar = window.confirm(
      `Deseja realmente excluir a manutenção #${manutencao.id}?\n\nEssa ação não poderá ser desfeita.`
    )

    if (!confirmar) return

    setDeletingId(manutencao.id)
    setActionError('')
    setSuccessMessage('')

    try {
      const { data, error } = await supabase
        .from('manutencoes')
        .delete()
        .eq('id', manutencao.id)
        .select('id')
        .maybeSingle()

      if (error) throw error

      if (!data) {
        throw new Error(
          'Nenhum registro foi excluído. Verifique as permissões e tente novamente.'
        )
      }

      setSuccessMessage(`Manutenção #${manutencao.id} excluída com sucesso.`)
      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao excluir manutenção:', error)
      setActionError(getErroMensagem(error))
    } finally {
      if (isMountedRef.current) {
        setDeletingId(null)
      }
    }
  }

  const totalManutencoes = manutencoes.length

  const pendentes = manutencoes.filter(
    (m) => normalizeStatus(m.status) === 'pendente'
  ).length

  const emAndamento = manutencoes.filter(
    (m) => normalizeStatus(m.status) === 'em andamento'
  ).length

  const concluidas = manutencoes.filter(
    (m) => normalizeStatus(m.status) === 'concluida'
  ).length

  const custoTotal = manutencoes.reduce(
    (total, m) => total + Number(m.custo || 0),
    0
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 text-slate-100 md:p-6">

      {/* CABEÇALHO */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-500">
            <Wrench size={13} />
            Gestão operacional
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white md:text-3xl">
            Manutenções
          </h2>

          <p className="mt-1 text-xs text-slate-500 md:text-sm">
            Histórico e acompanhamento de reparos da frota.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {isAdmin && (
            <button
              type="button"
              onClick={abrirNovo}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-[#07130f] shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-[#0b1120] md:text-sm"
            >
              <Plus size={16} />
              Nova manutenção
            </button>
          )}

          <button
            type="button"
            onClick={() => void fetchData(true)}
            disabled={loading || refreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#263449] bg-[#172235] px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-slate-600 hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          >
            <RefreshCw
              size={15}
              className={refreshing ? 'animate-spin' : ''}
            />
            {refreshing ? 'Atualizando...' : 'Atualizar dados'}
          </button>
        </div>
      </div>

      {/* PERFIL DE ACESSO */}
      <div className={`flex items-start gap-3 rounded-2xl border p-4 ${
        isAdmin
          ? 'border-emerald-500/20 bg-emerald-500/[0.04]'
          : 'border-blue-500/20 bg-blue-500/[0.04]'
      }`}>
        <div className={`rounded-xl p-2 ${
          isAdmin ? 'bg-emerald-500/10' : 'bg-blue-500/10'
        }`}>
          <ClipboardList
            size={19}
            className={isAdmin ? 'text-emerald-400' : 'text-blue-400'}
          />
        </div>

        <div className="min-w-0">
          <p className={`text-xs font-bold ${
            isAdmin ? 'text-emerald-300' : 'text-blue-300'
          }`}>
            {isAdmin
              ? 'Administrador · Gerenciamento completo'
              : 'Modo demonstração · Somente leitura'}
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {isAdmin
              ? 'Você pode cadastrar, editar, alterar o status e excluir registros de manutenção.'
              : 'Este ambiente permite consultar o histórico de manutenções, sem alterar os registros.'}
          </p>
        </div>
      </div>

      {/* MENSAGENS */}
      {successMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3">
          <CheckCircle size={17} className="mt-0.5 shrink-0 text-emerald-400" />
          <p className="text-xs text-emerald-300">{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="ml-auto rounded-lg p-1 text-slate-500 transition hover:bg-white/5 hover:text-white"
            aria-label="Fechar mensagem"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {actionError && !modalOpen && (
        <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.05] p-3">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-400" />
          <p className="break-words text-xs text-red-300">{actionError}</p>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="ml-auto rounded-lg p-1 text-slate-500 transition hover:bg-white/5 hover:text-white"
            aria-label="Fechar mensagem"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* INDICADORES */}
      {!loading && !errorMessage && (
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">

          <div className="rounded-2xl border border-[#263449] bg-[#111827] p-4 transition hover:border-slate-600 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 md:text-xs">
                Total
              </p>
              <div className="rounded-lg bg-blue-500/10 p-2">
                <Wrench size={16} className="text-blue-400" />
              </div>
            </div>

            <p className="mt-3 text-2xl font-black text-white md:text-3xl">
              {totalManutencoes}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Registros de manutenção
            </p>
          </div>

          <div className="rounded-2xl border border-[#263449] bg-[#111827] p-4 transition hover:border-amber-500/30 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 md:text-xs">
                Pendentes
              </p>
              <div className="rounded-lg bg-amber-500/10 p-2">
                <AlertCircle size={16} className="text-amber-400" />
              </div>
            </div>

            <p className="mt-3 text-2xl font-black text-amber-400 md:text-3xl">
              {pendentes}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Aguardando atendimento
            </p>
          </div>

          <div className="rounded-2xl border border-[#263449] bg-[#111827] p-4 transition hover:border-blue-500/30 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 md:text-xs">
                Em andamento
              </p>
              <div className="rounded-lg bg-blue-500/10 p-2">
                <Clock size={16} className="text-blue-400" />
              </div>
            </div>

            <p className="mt-3 text-2xl font-black text-blue-400 md:text-3xl">
              {emAndamento}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Serviços em execução
            </p>
          </div>

          <div className="rounded-2xl border border-[#263449] bg-[#111827] p-4 transition hover:border-emerald-500/30 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 md:text-xs">
                Concluídas
              </p>
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <CheckCircle size={16} className="text-emerald-400" />
              </div>
            </div>

            <p className="mt-3 text-2xl font-black text-emerald-400 md:text-3xl">
              {concluidas}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Serviços finalizados
            </p>
          </div>
        </div>
      )}

      {/* CUSTO TOTAL */}
      {!loading && !errorMessage && (
        <div className="relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-[#10251f] via-[#111f20] to-[#111827] p-4 md:p-5">
          <div className="relative z-10">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Custo total registrado
            </p>

            <p className="mt-2 text-xl font-black text-emerald-400 md:text-2xl">
              {formatarMoeda(custoTotal)}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Soma dos custos de todas as manutenções
            </p>
          </div>

          <div className="relative z-10 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3">
            <DollarSign size={23} className="text-emerald-400" />
          </div>

          <div className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-emerald-500/[0.06] blur-2xl" />
        </div>
      )}

      {/* CARREGAMENTO */}
      {loading && (
        <div className="animate-pulse rounded-2xl border border-[#263449] bg-[#111827] p-8 text-sm text-slate-400">
          <div className="mb-3 flex items-center gap-2">
            <RefreshCw size={17} className="animate-spin text-emerald-400" />
            Carregando histórico de manutenções...
          </div>
          <div className="h-2 w-2/3 rounded-full bg-slate-700/50" />
        </div>
      )}

      {/* ERRO */}
      {!loading && errorMessage && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-6">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-red-400">
                Não foi possível carregar as manutenções.
              </p>

              <p className="mt-2 break-words text-xs text-slate-500">
                {errorMessage}
              </p>

              <button
                type="button"
                onClick={() => void fetchData(true)}
                disabled={refreshing}
                className="mt-4 flex items-center gap-2 rounded-lg border border-[#263449] bg-[#172235] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e293b] disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={refreshing ? 'animate-spin' : ''}
                />
                Tentar novamente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LISTA DE MANUTENÇÕES */}
      {!loading && !errorMessage && (
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-white md:text-base">
                Histórico de serviços
              </h3>
              <p className="mt-1 text-[10px] text-slate-500">
                Acompanhamento dos serviços registrados na frota
              </p>
            </div>

            <span className="shrink-0 rounded-lg border border-[#263449] bg-[#111827] px-3 py-1.5 text-[10px] font-bold text-slate-400 md:text-xs">
              {totalManutencoes} registro(s)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">

            {manutencoes.map((m) => (
              <div
                key={m.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#263449] bg-[#111827] p-5 shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-500/20 hover:bg-[#131e2e] md:rounded-3xl md:p-6"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#263449] pb-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="rounded-lg bg-emerald-500/10 p-2">
                        <Car size={15} className="text-emerald-400" />
                      </div>

                      <span
                        className="truncate text-xs font-bold text-slate-200 md:text-sm"
                        title={getVeiculoTexto(m)}
                      >
                        {getVeiculoTexto(m)}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[9px] font-black uppercase tracking-wider md:text-[10px] ${getStatusStyle(m.status)}`}
                    >
                      {getStatusLabel(m.status)}
                    </span>
                  </div>

                  <div className="mb-4 flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-2">
                      <Wrench size={15} className="text-emerald-400" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 md:text-[10px]">
                        Descrição
                      </p>

                      <p className="mt-1 break-words text-sm font-bold leading-snug text-white md:text-base">
                        {m.descricao || 'Descrição não informada'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-[#263449]/70 bg-[#0b1120]/70 p-3 md:rounded-2xl md:p-4">

                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <Calendar size={14} />
                        Data
                      </span>

                      <span className="font-mono text-xs font-semibold text-slate-200">
                        {formatarData(m.data_manutencao)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <DollarSign size={14} />
                        Custo
                      </span>

                      <span className="font-mono text-xs font-bold text-emerald-400">
                        {formatarMoeda(m.custo)}
                      </span>
                    </div>

                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <span className="shrink-0 text-xs font-medium text-slate-500">
                        Oficina
                      </span>

                      <span
                        className="flex-1 truncate text-right text-xs font-semibold text-slate-200"
                        title={m.oficina || 'Não informada'}
                      >
                        {m.oficina || 'Não informada'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#263449] pt-3">
                  <p className="text-[10px] font-medium text-slate-600">
                    Registro #{m.id}
                  </p>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => abrirEdicao(m)}
                        className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-2 text-blue-400 transition hover:border-blue-500/40 hover:bg-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        title="Editar manutenção"
                        aria-label={`Editar manutenção ${m.id}`}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => void excluirManutencao(m)}
                        disabled={deletingId === m.id}
                        className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:border-red-500/40 hover:bg-red-500/20 focus:outline-none focus:ring-2 focus:ring-red-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                        title="Excluir manutenção"
                        aria-label={`Excluir manutenção ${m.id}`}
                      >
                        {deletingId === m.id
                          ? <RefreshCw size={15} className="animate-spin" />
                          : <Trash2 size={15} />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {manutencoes.length === 0 && (
              <div className="col-span-full rounded-3xl border border-dashed border-[#334155] bg-[#111827]/50 p-10 text-center md:p-12">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#263449] bg-[#172235]">
                  <Wrench size={25} className="text-slate-500" />
                </div>

                <p className="text-sm font-bold text-slate-300">
                  Nenhuma manutenção cadastrada.
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Quando houver registros, eles aparecerão neste histórico.
                </p>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={abrirNovo}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-[#07130f] transition hover:bg-emerald-400"
                  >
                    <Plus size={15} />
                    Cadastrar manutenção
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE CADASTRO E EDIÇÃO */}
      {modalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#334155] bg-[#111827] shadow-2xl shadow-black/40">

            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#263449] bg-[#111827]/95 p-5 backdrop-blur">
              <div>
                <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                  <Wrench size={13} />
                  Gestão de manutenção
                </div>

                <h3 className="text-lg font-black text-white">
                  {editing ? 'Editar manutenção' : 'Nova manutenção'}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Informe os dados do serviço.
                </p>
              </div>

              <button
                type="button"
                onClick={fecharModal}
                disabled={saving}
                className="rounded-xl border border-[#263449] bg-[#172235] p-2 text-slate-400 transition hover:bg-[#1e293b] hover:text-white disabled:opacity-50"
                aria-label="Fechar modal"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={salvarManutencao} className="space-y-4 p-5">

              {actionError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.05] p-3">
                  <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-400" />
                  <p className="break-words text-xs text-red-300">
                    {actionError}
                  </p>
                </div>
              )}

              <div>
                <label className={labelClass}>
                  Veículo *
                </label>

                <div className="relative">
                  <Car
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <select
                    required
                    value={form.veiculo_id}
                    onChange={(e) => setForm((prev) => ({
                      ...prev,
                      veiculo_id: e.target.value
                    }))}
                    className={`${inputClass} appearance-none pl-10`}
                  >
                    <option value="">Selecione um veículo</option>
                    {veiculos.map((veiculo) => (
                      <option key={veiculo.id} value={veiculo.id}>
                        {veiculo.modelo} — {veiculo.placa}
                      </option>
                    ))}
                  </select>
                </div>

                {veiculos.length === 0 && (
                  <p className="mt-2 text-[11px] text-amber-400">
                    Nenhum veículo disponível para seleção.
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass}>
                  Descrição do serviço *
                </label>

                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={form.descricao}
                  onChange={(e) => setForm((prev) => ({
                    ...prev,
                    descricao: e.target.value
                  }))}
                  placeholder="Descreva o serviço realizado ou necessário..."
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Data da manutenção
                  </label>

                  <input
                    type="date"
                    value={form.data_manutencao}
                    onChange={(e) => setForm((prev) => ({
                      ...prev,
                      data_manutencao: e.target.value
                    }))}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Custo (R$)
                  </label>

                  <input
                    type="text"
                    inputMode="decimal"
                    value={form.custo}
                    onChange={(e) => setForm((prev) => ({
                      ...prev,
                      custo: e.target.value
                    }))}
                    placeholder="0,00"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Oficina
                </label>

                <input
                  type="text"
                  maxLength={150}
                  value={form.oficina}
                  onChange={(e) => setForm((prev) => ({
                    ...prev,
                    oficina: e.target.value
                  }))}
                  placeholder="Nome da oficina ou prestador"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Status
                </label>

                <select
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({
                    ...prev,
                    status: e.target.value
                  }))}
                  className={inputClass}
                >
                  <option value="PENDENTE">Pendente</option>
                  <option value="EM_ANDAMENTO">Em andamento</option>
                  <option value="CONCLUIDA">Concluída</option>
                </select>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[#263449] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={fecharModal}
                  disabled={saving}
                  className="rounded-xl border border-[#334155] bg-[#172235] px-4 py-3 text-sm font-bold text-slate-300 transition hover:bg-[#1e293b] hover:text-white disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={saving || veiculos.length === 0}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-[#07130f] shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-[#111827] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? <RefreshCw size={16} className="animate-spin" />
                    : <Save size={16} />}
                  {saving
                    ? 'Salvando...'
                    : editing
                      ? 'Salvar alterações'
                      : 'Cadastrar manutenção'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
