
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  User,
  IdCard,
  Phone,
  UserCheck,
  RefreshCw,
  Users,
  ShieldCheck,
  Plus,
  Edit3,
  Trash2,
  X,
  UserRound,
  BadgeCheck,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/app/contexts/AuthContext'

interface Motorista {
  id: number
  nome: string
  cnh: string
  categoria_cnh: string | null
  telefone: string | null
  status: string | null
}

interface MotoristaForm {
  nome: string
  cnh: string
  categoria_cnh: string
  telefone: string
  status: string
}

const FORM_INICIAL: MotoristaForm = {
  nome: '',
  cnh: '',
  categoria_cnh: '',
  telefone: '',
  status: 'ATIVO',
}

export default function Motoristas() {
  const { isAdmin } = useAuth()

  const [motoristas, setMotoristas] = useState<Motorista[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState<MotoristaForm>(FORM_INICIAL)
  const [salvando, setSalvando] = useState(false)
  const [excluindoId, setExcluindoId] = useState<number | null>(null)
  const [erroAcao, setErroAcao] = useState('')

  const isFetchingRef = useRef(false)
  const isMountedRef = useRef(false)

  const fetchData = useCallback(async () => {
    if (isFetchingRef.current) return

    isFetchingRef.current = true

    try {
      const { data, error } = await supabase
        .from('motoristas')
        .select('*')
        .order('nome')

      if (error) throw error

      if (isMountedRef.current) {
        setMotoristas((data ?? []) as Motorista[])
        setErrorMessage('')
      }
    } catch (error: unknown) {
      console.error('Erro ao buscar motoristas:', error)

      if (isMountedRef.current) {
        setErrorMessage(
          'Não foi possível carregar os motoristas. Tente novamente.'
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
      .channel('motoristas_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'motoristas',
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

  const normalizeStatus = (status: string | null) => {
    return status?.trim().toLowerCase() ?? ''
  }

  const getStatusStyle = (status: string | null) => {
    switch (normalizeStatus(status)) {
      case 'ativo':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'

      case 'ocupado':
      case 'em viagem':
      case 'viagem':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20'

      case 'suspenso':
      case 'inativo':
        return 'bg-red-500/10 text-red-400 border border-red-500/20'

      default:
        return 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20'
    }
  }

  const getStatusLabel = (status: string | null) => {
    switch (normalizeStatus(status)) {
      case 'ativo':
        return 'Ativo'

      case 'ocupado':
      case 'em viagem':
      case 'viagem':
        return 'Em viagem'

      case 'suspenso':
        return 'Suspenso'

      case 'inativo':
        return 'Inativo'

      default:
        return status || 'Não informado'
    }
  }

  const totalAtivos = motoristas.filter(
    (m) => normalizeStatus(m.status) === 'ativo'
  ).length

  function abrirCadastro() {
    if (!isAdmin) return

    setEditId(null)
    setForm({ ...FORM_INICIAL })
    setErroAcao('')
    setModalOpen(true)
  }

  function abrirEdicao(motorista: Motorista) {
    if (!isAdmin) return

    setEditId(motorista.id)
    setForm({
      nome: motorista.nome || '',
      cnh: motorista.cnh || '',
      categoria_cnh: motorista.categoria_cnh || '',
      telefone: motorista.telefone || '',
      status: motorista.status || 'ATIVO',
    })
    setErroAcao('')
    setModalOpen(true)
  }

  function fecharModal() {
    if (salvando) return

    setModalOpen(false)
    setEditId(null)
    setForm({ ...FORM_INICIAL })
    setErroAcao('')
  }

  async function salvarMotorista() {
    if (!isAdmin || salvando) return

    if (!form.nome.trim() || !form.cnh.trim()) {
      setErroAcao('Preencha o nome e o número da CNH.')
      return
    }

    setSalvando(true)
    setErroAcao('')

    try {
      const dados = {
        nome: form.nome.trim(),
        cnh: form.cnh.trim(),
        categoria_cnh: form.categoria_cnh.trim() || null,
        telefone: form.telefone.trim() || null,
        status: form.status,
      }

      const response = editId
        ? await supabase
            .from('motoristas')
            .update(dados)
            .eq('id', editId)
        : await supabase
            .from('motoristas')
            .insert([dados])

      if (response.error) throw response.error

      setModalOpen(false)
      setEditId(null)
      setForm({ ...FORM_INICIAL })

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao salvar motorista:', error)

      setErroAcao(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar o motorista.'
      )
    } finally {
      setSalvando(false)
    }
  }

  async function excluirMotorista(id: number) {
    if (!isAdmin || excluindoId !== null) return

    const confirmar = window.confirm(
      'Deseja realmente excluir este motorista?'
    )

    if (!confirmar) return

    setExcluindoId(id)
    setErroAcao('')

    try {
      const { error } = await supabase
        .from('motoristas')
        .delete()
        .eq('id', id)

      if (error) throw error

      await fetchData()
    } catch (error: unknown) {
      console.error('Erro ao excluir motorista:', error)

      window.alert(
        error instanceof Error
          ? `Não foi possível excluir o motorista: ${error.message}`
          : 'Não foi possível excluir o motorista.'
      )
    } finally {
      setExcluindoId(null)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-[#263449] bg-[#0b1120] px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/10'

  const labelClass =
    'text-xs font-semibold uppercase tracking-wider text-slate-400'

  return (
    <div className="space-y-7">
      {/* CABEÇALHO */}

      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <Users size={14} />
            Gestão operacional
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Motoristas
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Consulta e gerenciamento dos condutores da equipe operacional.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin ? (
            <button
              type="button"
              onClick={abrirCadastro}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-[#07130f] shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-400"
            >
              <Plus size={18} />
              Novo Motorista
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
              <ShieldCheck size={17} className="text-emerald-400" />
              <span className="text-xs font-bold text-emerald-400">
                Somente leitura
              </span>
            </div>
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

      {/* INDICADORES */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-[#263449] bg-[#111827] p-5 shadow-lg shadow-black/5 transition hover:border-slate-600">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
            <Users size={22} className="text-blue-400" />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total de motoristas
            </p>

            <p className="mt-1 text-2xl font-bold tabular-nums text-white">
              {loading ? '—' : motoristas.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Condutores cadastrados
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#263449] bg-[#111827] p-5 shadow-lg shadow-black/5 transition hover:border-emerald-500/30">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">
            <UserCheck size={22} className="text-emerald-400" />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Motoristas ativos
            </p>

            <p className="mt-1 text-2xl font-bold tabular-nums text-white">
              {loading ? '—' : totalAtivos}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Disponíveis para operação
            </p>
          </div>
        </div>
      </div>

      {/* AVISO DE ACESSO */}

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.04] p-4">
        <ShieldCheck
          size={19}
          className="mt-0.5 shrink-0 text-emerald-400"
        />

        <div>
          <p className="text-sm font-semibold text-emerald-300">
            {isAdmin
              ? 'Acesso administrativo'
              : 'Modo demonstração · Somente leitura'}
          </p>

          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {isAdmin
              ? 'Você está acessando o gerenciamento de motoristas como administrador.'
              : 'Os dados dos motoristas são apresentados para consulta. As operações de cadastro, edição e exclusão estão disponíveis somente para o administrador.'}
          </p>
        </div>
      </div>

      {erroAcao && !modalOpen && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
          {erroAcao}
        </div>
      )}

      {/* CARREGAMENTO */}

      {loading && (
        <div className="animate-pulse rounded-2xl border border-[#263449] bg-[#111827] p-12 text-center">
          <RefreshCw
            size={25}
            className="mx-auto mb-3 animate-spin text-emerald-500"
          />
          <p className="text-sm text-slate-400">
            Buscando motoristas na base de dados...
          </p>
        </div>
      )}

      {/* ERRO DE CONSULTA */}

      {!loading && errorMessage && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
          <p className="text-sm font-semibold text-red-400">
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#263449] bg-[#172235] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1e293b] disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? 'animate-spin' : ''}
            />
            Tentar novamente
          </button>
        </div>
      )}

      {/* LISTAGEM */}

      {!loading && !errorMessage && (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {motoristas.map((m) => (
            <div
              key={m.id}
              className="group flex flex-col justify-between rounded-2xl border border-[#263449] bg-[#111827] p-5 shadow-lg shadow-black/5 transition duration-300 hover:-translate-y-0.5 hover:border-emerald-500/30 hover:shadow-xl hover:shadow-black/10"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/10 transition group-hover:border-emerald-500/30">
                      <UserRound size={22} className="text-emerald-400" />
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words text-base font-bold text-white transition group-hover:text-emerald-300">
                        {m.nome}
                      </h3>

                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <IdCard size={12} />
                        CNH:
                        <span className="break-all font-mono text-slate-300">
                          {m.cnh}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${getStatusStyle(m.status)}`}
                  >
                    {getStatusLabel(m.status)}
                  </span>
                </div>

                <div className="my-5 border-t border-[#263449]" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#263449]/70 bg-[#0b1120]/60 p-3">
                    <span className="flex items-center gap-2 text-xs text-slate-400">
                      <BadgeCheck size={15} className="text-purple-400" />
                      Categoria CNH
                    </span>

                    <span className="rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 font-mono text-xs font-bold text-purple-300">
                      {m.categoria_cnh || '—'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#263449]/70 bg-[#0b1120]/60 p-3">
                    <span className="flex shrink-0 items-center gap-2 text-xs text-slate-400">
                      <Phone size={14} className="text-slate-500" />
                      Telefone
                    </span>

                    <span className="break-all text-right font-mono text-xs text-slate-200">
                      {m.telefone || 'Não informado'}
                    </span>
                  </div>
                </div>
              </div>

              {isAdmin ? (
                <div className="mt-5 flex gap-2 border-t border-[#263449] pt-4">
                  <button
                    type="button"
                    onClick={() => abrirEdicao(m)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#334155] bg-[#172235] px-3 py-2.5 text-xs font-bold text-slate-300 transition hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-300"
                  >
                    <Edit3 size={14} />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => void excluirMotorista(m.id)}
                    disabled={excluindoId !== null}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/15 bg-red-500/5 px-4 py-2.5 text-xs font-bold text-red-400 transition hover:border-red-500/30 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {excluindoId === m.id ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Excluir
                  </button>
                </div>
              ) : (
                <div className="mt-5 flex items-center justify-center gap-2 border-t border-[#263449] pt-4 text-slate-500">
                  <ShieldCheck size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Registro para consulta
                  </span>
                </div>
              )}
            </div>
          ))}

          {motoristas.length === 0 && (
            <div className="col-span-full rounded-2xl border border-dashed border-[#334155] bg-[#111827]/50 p-12 text-center">
              <Users
                size={34}
                className="mx-auto mb-3 text-slate-600"
              />

              <p className="font-semibold text-slate-300">
                Nenhum motorista cadastrado
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Não existem registros disponíveis na base operacional.
              </p>

              {isAdmin && (
                <button
                  type="button"
                  onClick={abrirCadastro}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-[#07130f] transition hover:bg-emerald-400"
                >
                  <Plus size={16} />
                  Cadastrar motorista
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL */}

      {modalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5">
          <div className="relative my-auto max-h-[94vh] w-full max-w-xl space-y-6 overflow-y-auto rounded-2xl border border-[#334155] bg-[#111827] p-5 shadow-2xl shadow-black/40 sm:p-7">
            <button
              type="button"
              onClick={fecharModal}
              disabled={salvando}
              className="absolute right-5 top-5 rounded-lg p-2 text-slate-500 transition hover:bg-[#1e293b] hover:text-white disabled:opacity-50"
              aria-label="Fechar formulário"
            >
              <X size={19} />
            </button>

            <div className="pr-10">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                <User size={14} />
                Cadastro operacional
              </div>

              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {editId ? 'Editar Motorista' : 'Novo Motorista'}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Informe os dados do condutor.
              </p>
            </div>

            {erroAcao && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
                {erroAcao}
              </div>
            )}

            <div className="space-y-5">
              <div className="space-y-2">
                <label className={labelClass}>
                  Nome completo
                </label>

                <input
                  type="text"
                  className={inputClass}
                  placeholder="Nome do motorista"
                  value={form.nome}
                  onChange={(e) =>
                    setForm({ ...form, nome: e.target.value })
                  }
                  maxLength={150}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className={labelClass}>
                    Número da CNH
                  </label>

                  <input
                    type="text"
                    className={`${inputClass} font-mono`}
                    placeholder="Número da habilitação"
                    value={form.cnh}
                    onChange={(e) =>
                      setForm({ ...form, cnh: e.target.value })
                    }
                    maxLength={30}
                  />
                </div>

                <div className="space-y-2">
                  <label className={labelClass}>
                    Categoria CNH
                  </label>

                  <select
                    className={inputClass}
                    value={form.categoria_cnh}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        categoria_cnh: e.target.value,
                      })
                    }
                  >
                    <option value="">Não informada</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                    <option value="E">E</option>
                    <option value="AB">AB</option>
                    <option value="AC">AC</option>
                    <option value="AD">AD</option>
                    <option value="AE">AE</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className={labelClass}>
                  Telefone
                </label>

                <input
                  type="tel"
                  className={inputClass}
                  placeholder="(00) 00000-0000"
                  value={form.telefone}
                  onChange={(e) =>
                    setForm({ ...form, telefone: e.target.value })
                  }
                  maxLength={30}
                />
              </div>

              <div className="space-y-2">
                <label className={labelClass}>
                  Status
                </label>

                <select
                  className={inputClass}
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value })
                  }
                >
                  <option value="ATIVO">Ativo</option>
                  <option value="OCUPADO">Em viagem</option>
                  <option value="SUSPENSO">Suspenso</option>
                  <option value="INATIVO">Inativo</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#263449] pt-5 sm:flex-row">
              <button
                type="button"
                onClick={fecharModal}
                disabled={salvando}
                className="rounded-xl border border-[#334155] bg-[#172235] px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-[#1e293b] hover:text-white disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void salvarMotorista()}
                disabled={salvando}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-[#07130f] shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {salvando && (
                  <RefreshCw size={15} className="animate-spin" />
                )}

                {salvando ? 'Salvando...' : 'Salvar Motorista'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
