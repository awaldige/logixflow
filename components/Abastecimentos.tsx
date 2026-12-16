
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Fuel,
  Gauge,
  User,
  DollarSign,
  Calendar,
  RefreshCw,
  AlertCircle,
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  CheckCircle,
  Route
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/app/contexts/AuthContext'

interface VeiculoRelacionado {
  placa: string
  modelo: string
}

interface MotoristaRelacionado {
  nome: string
}

interface Viagem {
  id: number
  origem: string
  destino: string
  veiculos: VeiculoRelacionado | VeiculoRelacionado[] | null
  motoristas: MotoristaRelacionado | MotoristaRelacionado[] | null
}

interface ViagemOpcao {
  id: number
  origem: string
  destino: string
}

interface Abastecimento {
  id: number
  viagem_id: number | null
  litros: number | string
  valor_litro: number | string
  total: number | string | null
  local_abastecimento: string | null
  created_at: string | null
  viagens: Viagem | Viagem[] | null
}

interface FormAbastecimento {
  viagem_id: string
  litros: string
  valor_litro: string
  local_abastecimento: string
}

const FORM_INICIAL: FormAbastecimento = {
  viagem_id: '',
  litros: '',
  valor_litro: '',
  local_abastecimento: ''
}

function getFirst<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null
  return Array.isArray(value) ? value[0] ?? null : value
}

function formatarMoeda(valor: number): string {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

function formatarData(data: string | null): string {
  if (!data) return 'Não informada'

  const date = new Date(data)

  if (Number.isNaN(date.getTime())) {
    return data
  }

  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function getTotal(item: Abastecimento): number {
  if (item.total !== null && item.total !== undefined) {
    return Number(item.total)
  }

  return Number(item.litros) * Number(item.valor_litro)
}

function getVeiculoInfo(item: Abastecimento): string {
  const viagem = getFirst(item.viagens)
  if (!viagem) return 'Não identificado'

  const veiculo = getFirst(viagem.veiculos)
  if (!veiculo) return 'Não cadastrado'

  return `${veiculo.placa} - ${veiculo.modelo}`
}

function getMotoristaInfo(item: Abastecimento): string {
  const viagem = getFirst(item.viagens)
  if (!viagem) return 'Não identificado'

  const motorista = getFirst(viagem.motoristas)
  if (!motorista) return 'Não cadastrado'

  return motorista.nome
}

function getErroMensagem(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Não foi possível concluir a operação.'
}

function converterNumero(valor: string): number {
  return Number(valor.trim().replace(',', '.'))
}

export default function Abastecimentos() {
  const { isAdmin } = useAuth()

  const [abastecimentos, setAbastecimentos] = useState<Abastecimento[]>([])
  const [viagens, setViagens] = useState<ViagemOpcao[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const [errorMessage, setErrorMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Abastecimento | null>(null)
  const [form, setForm] = useState<FormAbastecimento>(FORM_INICIAL)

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
      const [abastecimentosResult, viagensResult] = await Promise.all([
        supabase
          .from('abastecimentos')
          .select(`
            id,
            viagem_id,
            litros,
            valor_litro,
            total,
            local_abastecimento,
            created_at,
            viagens (
              id,
              origem,
              destino,
              veiculos (
                placa,
                modelo
              ),
              motoristas (
                nome
              )
            )
          `)
          .order('id', { ascending: false }),

        supabase
          .from('viagens')
          .select('id, origem, destino')
          .order('id', { ascending: false })
      ])

      if (abastecimentosResult.error) {
        throw abastecimentosResult.error
      }

      if (viagensResult.error) {
        throw viagensResult.error
      }

      if (isMountedRef.current) {
        setAbastecimentos(
          (abastecimentosResult.data || []) as unknown as Abastecimento[]
        )
        setViagens((viagensResult.data || []) as ViagemOpcao[])
        setErrorMessage('')
      }
    } catch (error: unknown) {
      console.error('Erro ao buscar abastecimentos:', error)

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
      .channel('abastecimentos_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'abastecimentos'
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
    setForm(FORM_INICIAL)
    setActionError('')
    setSuccessMessage('')
    setModalOpen(true)
  }

  const abrirEdicao = (item: Abastecimento) => {
    if (!isAdmin) return

    setEditing(item)
    setForm({
      viagem_id: item.viagem_id ? String(item.viagem_id) : '',
      litros: String(item.litros ?? ''),
      valor_litro: String(item.valor_litro ?? ''),
      local_abastecimento: item.local_abastecimento || ''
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

  const salvarAbastecimento = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (!isAdmin || saving) return

    const litros = converterNumero(form.litros)
    const valorLitro = converterNumero(form.valor_litro)

    if (!Number.isFinite(litros) || litros <= 0) {
      setActionError('Informe uma quantidade de litros maior que zero.')
      return
    }

    if (!Number.isFinite(valorLitro) || valorLitro <= 0) {
      setActionError('Informe um preço por litro maior que zero.')
      return
    }

    const total = Number((litros * valorLitro).toFixed(2))

    setSaving(true)
    setActionError('')

    try {
      const dados = {
        viagem_id: form.viagem_id ? Number(form.viagem_id) : null,
        litros,
        valor_litro: valorLitro,
        total,
        local_abastecimento: form.local_abastecimento.trim() || null
      }

      if (editing) {
        const { data, error } = await supabase
          .from('abastecimentos')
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

        setSuccessMessage('Abastecimento atualizado com sucesso.')
      } else {
        const { error } = await supabase
          .from('abastecimentos')
          .insert(dados)

        if (error) throw error

        setSuccessMessage('Abastecimento cadastrado com sucesso.')
      }

      setModalOpen(false)
      setEditing(null)
      setForm(FORM_INICIAL)

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao salvar abastecimento:', error)
      setActionError(getErroMensagem(error))
    } finally {
      if (isMountedRef.current) {
        setSaving(false)
      }
    }
  }

  const excluirAbastecimento = async (item: Abastecimento) => {
    if (!isAdmin || deletingId !== null) return

    const confirmar = window.confirm(
      `Deseja realmente excluir o abastecimento #${item.id}?\n\nEssa ação não poderá ser desfeita.`
    )

    if (!confirmar) return

    setDeletingId(item.id)
    setActionError('')
    setSuccessMessage('')

    try {
      const { data, error } = await supabase
        .from('abastecimentos')
        .delete()
        .eq('id', item.id)
        .select('id')
        .maybeSingle()

      if (error) throw error

      if (!data) {
        throw new Error(
          'Nenhum registro foi excluído. Verifique as permissões e tente novamente.'
        )
      }

      setSuccessMessage(`Abastecimento #${item.id} excluído com sucesso.`)
      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao excluir abastecimento:', error)
      setActionError(getErroMensagem(error))
    } finally {
      if (isMountedRef.current) {
        setDeletingId(null)
      }
    }
  }

  const totalRegistros = abastecimentos.length

  const totalLitros = abastecimentos.reduce(
    (total, item) => total + Number(item.litros || 0),
    0
  )

  const custoTotal = abastecimentos.reduce(
    (total, item) => total + getTotal(item),
    0
  )

  const mediaPrecoLitro = totalLitros > 0
    ? abastecimentos.reduce(
        (total, item) =>
          total +
          Number(item.litros || 0) * Number(item.valor_litro || 0),
        0
      ) / totalLitros
    : 0

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 text-slate-100 md:p-6">

      {/* CABEÇALHO */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-7 rounded-full bg-emerald-500" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">
              Gestão operacional
            </span>
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white md:text-3xl">
            Abastecimentos
          </h2>

          <p className="mt-1 text-xs text-slate-400 md:text-sm">
            Histórico e acompanhamento dos abastecimentos da frota.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {isAdmin && (
            <button
              type="button"
              onClick={abrirNovo}
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1120] md:text-sm"
            >
              <Plus size={16} />
              Novo abastecimento
            </button>
          )}

          <button
            type="button"
            onClick={() => void fetchData(true)}
            disabled={loading || refreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#263449] bg-[#172235] px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-slate-600 hover:bg-[#1e293b] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 md:text-sm"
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
          ? 'border-emerald-500/20 bg-emerald-500/[0.06]'
          : 'border-sky-500/20 bg-sky-500/[0.06]'
      }`}>
        <div className={`rounded-xl p-2 ${
          isAdmin ? 'bg-emerald-500/10' : 'bg-sky-500/10'
        }`}>
          <ClipboardList
            size={19}
            className={isAdmin ? 'text-emerald-400' : 'text-sky-400'}
          />
        </div>

        <div className="min-w-0">
          <p className={`text-xs font-bold ${
            isAdmin ? 'text-emerald-300' : 'text-sky-300'
          }`}>
            {isAdmin
              ? 'Administrador · Gerenciamento completo'
              : 'Modo demonstração · Somente leitura'}
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {isAdmin
              ? 'Você pode cadastrar, editar e excluir registros de abastecimento.'
              : 'Este ambiente permite consultar o histórico de abastecimentos, sem alterar os registros.'}
          </p>
        </div>
      </div>

      {/* MENSAGENS */}
      {successMessage && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
          <CheckCircle size={17} className="mt-0.5 shrink-0 text-emerald-400" />
          <p className="flex-1 text-xs text-emerald-300">{successMessage}</p>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="rounded-lg p-1 text-slate-500 transition hover:bg-white/5 hover:text-white"
            aria-label="Fechar mensagem"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {actionError && !modalOpen && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3">
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-400" />
          <p className="flex-1 break-words text-xs text-red-300">{actionError}</p>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="rounded-lg p-1 text-slate-500 transition hover:bg-white/5 hover:text-white"
            aria-label="Fechar mensagem"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* INDICADORES */}
      {!loading && !errorMessage && (
        <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          <div className="group rounded-2xl border border-[#263449] bg-[#111827] p-4 transition hover:border-slate-600 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 md:text-xs">
                Registros
              </p>
              <div className="rounded-xl bg-emerald-500/10 p-2">
                <Fuel size={17} className="text-emerald-400" />
              </div>
            </div>

            <p className="mt-3 text-2xl font-black tabular-nums text-white md:text-3xl">
              {totalRegistros}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Abastecimentos registrados
            </p>
          </div>

          <div className="group rounded-2xl border border-[#263449] bg-[#111827] p-4 transition hover:border-slate-600 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 md:text-xs">
                Volume total
              </p>
              <div className="rounded-xl bg-sky-500/10 p-2">
                <Gauge size={17} className="text-sky-400" />
              </div>
            </div>

            <p className="mt-3 text-2xl font-black tabular-nums text-white md:text-3xl">
              {totalLitros.toLocaleString('pt-BR', {
                maximumFractionDigits: 2
              })}
              <span className="ml-1 text-sm font-semibold text-slate-400">L</span>
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Litros abastecidos
            </p>
          </div>

          <div className="group rounded-2xl border border-[#263449] bg-[#111827] p-4 transition hover:border-slate-600 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 md:text-xs">
                Preço médio
              </p>
              <div className="rounded-xl bg-amber-500/10 p-2">
                <DollarSign size={17} className="text-amber-400" />
              </div>
            </div>

            <p className="mt-3 text-xl font-black tabular-nums text-amber-400 md:text-2xl">
              {formatarMoeda(mediaPrecoLitro)}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Média ponderada por litro
            </p>
          </div>

          <div className="group rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-[#111f20] to-[#111827] p-4 transition hover:border-emerald-500/40 md:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 md:text-xs">
                Custo total
              </p>
              <div className="rounded-xl bg-emerald-500/10 p-2">
                <DollarSign size={17} className="text-emerald-400" />
              </div>
            </div>

            <p className="mt-3 text-xl font-black tabular-nums text-emerald-400 md:text-2xl">
              {formatarMoeda(custoTotal)}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Valor dos abastecimentos
            </p>
          </div>
        </div>
      )}

      {/* CARREGAMENTO */}
      {loading && (
        <div className="animate-pulse rounded-2xl border border-[#263449] bg-[#111827] p-8 text-sm text-slate-400">
          <div className="mb-3 h-3 w-40 rounded bg-slate-700/60" />
          <div className="h-3 w-64 max-w-full rounded bg-slate-800" />
          <p className="mt-5">Carregando abastecimentos...</p>
        </div>
      )}

      {/* ERRO */}
      {!loading && errorMessage && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.05] p-6">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-red-300">
                Não foi possível carregar os abastecimentos.
              </p>

              <p className="mt-2 break-words text-xs text-slate-400">
                {errorMessage}
              </p>

              <button
                type="button"
                onClick={() => void fetchData(true)}
                disabled={refreshing}
                className="mt-4 rounded-xl border border-[#334155] bg-[#172235] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1e293b] disabled:opacity-50"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LISTA DE ABASTECIMENTOS */}
      {!loading && !errorMessage && (
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <span className="h-1 w-5 rounded-full bg-emerald-500" />
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                  Registros
                </span>
              </div>

              <h3 className="text-sm font-black text-white md:text-base">
                Histórico de abastecimentos
              </h3>
            </div>

            <span className="rounded-lg border border-[#263449] bg-[#111827] px-3 py-1.5 text-[10px] font-semibold text-slate-400 md:text-xs">
              {totalRegistros} registro(s)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {abastecimentos.map((item) => (
              <div
                key={item.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#263449] bg-[#111827] p-5 shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-0.5 hover:border-slate-600 hover:shadow-xl md:rounded-3xl md:p-6"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#263449] pb-3">
                    <span className="text-xs font-bold text-slate-400 md:text-sm">
                      Cupom #{item.id}
                    </span>

                    <span className="shrink-0 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-400">
                      {item.viagem_id
                        ? `Viagem #${item.viagem_id}`
                        : 'Sem viagem'}
                    </span>
                  </div>

                  <div className="mb-4 flex min-w-0 items-start gap-3">
                    <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.08] p-2">
                      <Fuel size={17} className="text-emerald-400" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500 md:text-[10px]">
                        Estabelecimento
                      </p>

                      <p
                        className="mt-1 break-words text-sm font-bold text-white md:text-base"
                        title={item.local_abastecimento || 'Não informado'}
                      >
                        {item.local_abastecimento || 'Não informado'}
                      </p>
                    </div>
                  </div>

                  <div className="mb-4 flex items-center gap-2 text-xs text-slate-400">
                    <Calendar size={14} className="shrink-0 text-slate-500" />
                    <span>{formatarData(item.created_at)}</span>
                  </div>

                  <div className="space-y-3 rounded-xl border border-[#263449]/80 bg-[#0b1120]/70 p-3 md:rounded-2xl md:p-4">
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500">
                        <User size={13} />
                        Motorista:
                      </span>

                      <span
                        className="flex-1 truncate text-right text-xs font-semibold text-slate-200"
                        title={getMotoristaInfo(item)}
                      >
                        {getMotoristaInfo(item)}
                      </span>
                    </div>

                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500">
                        <Gauge size={13} />
                        Veículo:
                      </span>

                      <span
                        className="flex-1 truncate text-right text-xs font-semibold text-slate-200"
                        title={getVeiculoInfo(item)}
                      >
                        {getVeiculoInfo(item)}
                      </span>
                    </div>

                    <div className="border-t border-[#263449] pt-3" />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        Litros:
                      </span>

                      <span className="font-mono text-xs font-semibold text-slate-200">
                        {Number(item.litros).toLocaleString('pt-BR', {
                          maximumFractionDigits: 2
                        })} L
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        Preço/Litro:
                      </span>

                      <span className="font-mono text-xs font-semibold text-slate-200">
                        {formatarMoeda(Number(item.valor_litro))}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#263449] pt-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 md:text-xs">
                        Valor total:
                      </span>

                      <span className="font-mono text-sm font-black text-emerald-400 md:text-base">
                        {formatarMoeda(getTotal(item))}
                      </span>
                    </div>

                    {item.total === null && (
                      <p className="text-right text-[10px] text-slate-500">
                        Total calculado a partir de litros × preço por litro.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#263449] pt-3">
                  <p className="text-[10px] font-medium text-slate-500">
                    Registro #{item.id}
                  </p>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => abrirEdicao(item)}
                        className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-2 text-sky-400 transition hover:border-sky-400/40 hover:bg-sky-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                        title="Editar abastecimento"
                        aria-label={`Editar abastecimento ${item.id}`}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => void excluirAbastecimento(item)}
                        disabled={deletingId === item.id}
                        className="rounded-xl border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:border-red-400/40 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        title="Excluir abastecimento"
                        aria-label={`Excluir abastecimento ${item.id}`}
                      >
                        {deletingId === item.id
                          ? <RefreshCw size={15} className="animate-spin" />
                          : <Trash2 size={15} />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {abastecimentos.length === 0 && (
              <div className="col-span-full rounded-3xl border border-dashed border-[#334155] bg-[#111827]/50 p-10 text-center md:p-12">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.07]">
                  <Fuel size={27} className="text-emerald-500/70" />
                </div>

                <p className="text-sm font-bold text-slate-300">
                  Nenhum abastecimento cadastrado.
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Quando houver registros, eles aparecerão neste histórico.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE CADASTRO E EDIÇÃO */}
      {modalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#334155] bg-[#111827] shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between gap-3 border-b border-[#263449] p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2.5">
                  <Fuel size={20} className="text-emerald-400" />
                </div>

                <div className="min-w-0">
                  <h3 className="text-lg font-black text-white">
                    {editing ? 'Editar abastecimento' : 'Novo abastecimento'}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Informe os dados do abastecimento.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={fecharModal}
                disabled={saving}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
                aria-label="Fechar modal"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={salvarAbastecimento} className="space-y-5 p-5">
              {actionError && (
                <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3">
                  <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-400" />
                  <p className="break-words text-xs text-red-300">
                    {actionError}
                  </p>
                </div>
              )}

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-300">
                  Viagem relacionada
                </label>

                <div className="relative">
                  <Route
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <select
                    value={form.viagem_id}
                    onChange={(e) => setForm((prev) => ({
                      ...prev,
                      viagem_id: e.target.value
                    }))}
                    className="w-full appearance-none rounded-xl border border-[#334155] bg-[#0b1120] py-3 pl-10 pr-4 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                  >
                    <option value="">Sem viagem relacionada</option>
                    {viagens.map((viagem) => (
                      <option key={viagem.id} value={viagem.id}>
                        Viagem #{viagem.id} — {viagem.origem} → {viagem.destino}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="mt-2 text-[10px] text-slate-500">
                  O vínculo com uma viagem é opcional.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-300">
                    Litros *
                  </label>

                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.litros}
                    onChange={(e) => setForm((prev) => ({
                      ...prev,
                      litros: e.target.value
                    }))}
                    placeholder="Ex.: 45,5"
                    className="w-full rounded-xl border border-[#334155] bg-[#0b1120] p-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-300">
                    Preço por litro (R$) *
                  </label>

                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.valor_litro}
                    onChange={(e) => setForm((prev) => ({
                      ...prev,
                      valor_litro: e.target.value
                    }))}
                    placeholder="Ex.: 5,89"
                    className="w-full rounded-xl border border-[#334155] bg-[#0b1120] p-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Total calculado
                    </p>

                    <p className="mt-2 text-xl font-black text-emerald-400">
                      {formatarMoeda(
                        Number.isFinite(converterNumero(form.litros)) &&
                        Number.isFinite(converterNumero(form.valor_litro))
                          ? converterNumero(form.litros) * converterNumero(form.valor_litro)
                          : 0
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-500/10 p-3">
                    <DollarSign size={21} className="text-emerald-400" />
                  </div>
                </div>

                <p className="mt-2 text-[10px] text-slate-500">
                  Litros × preço por litro.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-300">
                  Local do abastecimento
                </label>

                <input
                  type="text"
                  maxLength={200}
                  value={form.local_abastecimento}
                  onChange={(e) => setForm((prev) => ({
                    ...prev,
                    local_abastecimento: e.target.value
                  }))}
                  placeholder="Posto ou estabelecimento"
                  className="w-full rounded-xl border border-[#334155] bg-[#0b1120] p-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                />
              </div>

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-[#263449] pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={fecharModal}
                  disabled={saving}
                  className="rounded-xl border border-[#334155] bg-[#172235] px-4 py-3 text-sm font-bold text-slate-200 transition hover:bg-[#1e293b] disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827]"
                >
                  {saving
                    ? <RefreshCw size={16} className="animate-spin" />
                    : <Save size={16} />}
                  {saving
                    ? 'Salvando...'
                    : editing
                      ? 'Salvar alterações'
                      : 'Cadastrar abastecimento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
