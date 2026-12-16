
'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  LayoutDashboard,
  CarFront,
  Users,
  Route,
  Wrench,
  Fuel,
  Menu,
  X,
  LogOut,
  Settings,
  ShieldCheck,
  Activity,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '@/app/contexts/AuthContext'

interface NavbarProps {
  aba: string
  setAba: (aba: string) => void
}

const menus = [
  {
    nome: 'Dashboard',
    descricao: 'Visão geral',
    icone: LayoutDashboard,
  },
  {
    nome: 'Frota',
    descricao: 'Veículos cadastrados',
    icone: CarFront,
  },
  {
    nome: 'Motoristas',
    descricao: 'Gestão de condutores',
    icone: Users,
  },
  {
    nome: 'Viagens',
    descricao: 'Controle operacional',
    icone: Route,
  },
  {
    nome: 'Manutenções',
    descricao: 'Histórico técnico',
    icone: Wrench,
  },
  {
    nome: 'Abastecimentos',
    descricao: 'Controle de combustível',
    icone: Fuel,
  },
]

export default function Navbar({ aba, setAba }: NavbarProps) {
  const { isAdmin, loading, logout, session } = useAuth()

  const [menuAberto, setMenuAberto] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState('')

  const emailAdmin = session?.user.email

  const handleLogout = async () => {
    setErro('')
    setProcessando(true)

    try {
      const mensagemErro = await logout()

      if (mensagemErro) {
        setErro('Não foi possível encerrar a sessão.')
      }
    } catch {
      setErro('Não foi possível encerrar a sessão.')
    } finally {
      setProcessando(false)
    }
  }

  const selecionarAba = (nome: string) => {
    setAba(nome)
    setMenuAberto(false)
  }

  const conteudoMenu = (
    <>
      <div className="mb-8 flex shrink-0 items-center gap-3 px-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10">
          <Activity className="h-6 w-6 text-emerald-400" />
        </div>

        <div>
          <h1 className="text-xl font-black tracking-tight text-white">
            LOGIX<span className="text-emerald-400">FLOW</span>
          </h1>
          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Fleet Management
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMenuAberto(false)}
          className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mb-3 shrink-0 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
        Menu principal
      </div>

      <nav aria-label="Navegação principal" className="shrink-0 space-y-1.5">
        {menus.map((menu) => {
          const ativo = aba === menu.nome
          const Icone = menu.icone

          return (
            <button
              key={menu.nome}
              type="button"
              onClick={() => selecionarAba(menu.nome)}
              aria-current={ativo ? 'page' : undefined}
              className={`
                group flex w-full items-center gap-3 rounded-xl border
                px-3 py-3 text-left transition-all duration-200
                ${
                  ativo
                    ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                    : 'border-transparent text-slate-400 hover:border-slate-700/70 hover:bg-slate-800/70 hover:text-white'
                }
              `}
            >
              <Icone
                className={`h-5 w-5 shrink-0 ${
                  ativo
                    ? 'text-emerald-400'
                    : 'text-slate-500 group-hover:text-slate-300'
                }`}
              />

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  {menu.nome}
                </span>
                <span
                  className={`mt-0.5 block text-[10px] ${
                    ativo ? 'text-emerald-400/70' : 'text-slate-500'
                  }`}
                >
                  {menu.descricao}
                </span>
              </span>

              {ativo && (
                <ChevronRight className="h-4 w-4 shrink-0 text-emerald-400" />
              )}
            </button>
          )
        })}
      </nav>

      <div className="my-7 shrink-0 border-t border-slate-800" />

      <div className="shrink-0 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
        Sistema
      </div>

      <div className="mt-3 flex shrink-0 items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-200">
            {loading
              ? 'Verificando acesso'
              : isAdmin
                ? 'Administrador'
                : 'Visitante'}
          </p>
          <p className="truncate text-[10px] text-slate-500">
            {loading
              ? 'Aguarde...'
              : isAdmin
                ? emailAdmin
                : 'Somente consulta'}
          </p>
        </div>

        <span
          className={`h-2 w-2 rounded-full ${
            loading ? 'bg-amber-400' : 'bg-emerald-400'
          }`}
        />
      </div>

      {isAdmin && (
        <div className="mt-3 shrink-0 space-y-2">
          <Link
            href="/adm"
            onClick={() => setMenuAberto(false)}
            className="flex items-center gap-3 rounded-xl border border-slate-800 px-3 py-3 text-sm font-medium text-slate-300 transition hover:border-emerald-500/30 hover:bg-emerald-500/5 hover:text-emerald-400"
          >
            <Settings className="h-5 w-5" />
            Painel administrativo
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={processando || loading}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            <LogOut className="h-5 w-5" />
            {processando ? 'Encerrando sessão...' : 'Sair da conta'}
          </button>
        </div>
      )}

      {erro && (
        <p
          role="alert"
          className="mt-3 shrink-0 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400"
        >
          {erro}
        </p>
      )}

      <div className="mt-auto shrink-0 pt-8">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="text-xs font-semibold text-emerald-400">
              Sistema Online
            </span>
          </div>

          <p className="mt-2 text-[10px] leading-5 text-slate-500">
            Plataforma demonstrativa de gestão de frotas.
          </p>
          <p className="mt-2 text-[10px] font-bold tracking-wider text-slate-600">
            AW TECHNOLOGY
          </p>
        </div>
      </div>
    </>
  )

  return (
    <>
      {/* Cabeçalho mobile */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-[#0b1120]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div>
          <h1 className="text-xl font-black tracking-tight text-white">
            LOGIX<span className="text-emerald-400">FLOW</span>
          </h1>
          <p className="text-[9px] uppercase tracking-widest text-slate-500">
            Gestão de Frotas
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
          className="rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-400"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] flex-col overflow-y-auto border-r border-slate-800 bg-[#0d1525] px-4 py-6 lg:flex">
        {conteudoMenu}
      </aside>

      {/* Menu mobile */}
      {menuAberto && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMenuAberto(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <aside className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col overflow-y-auto border-r border-slate-800 bg-[#0d1525] px-4 py-6 shadow-2xl">
            {conteudoMenu}
          </aside>
        </div>
      )}
    </>
  )
}
