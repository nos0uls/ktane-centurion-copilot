import { useEffect } from 'react';
import { BookOpen, ExternalLink, Gamepad2, Smartphone, X } from 'lucide-react';
import { FIRST_RUN_STEPS, GAME_SETUP_LINKS, MANUAL_LINKS } from '../data/setupResources';

interface SetupModalProps {
  open: boolean;
  onClose: () => void;
}

export function SetupModal({ open, onClose }: SetupModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
    >
      <div
        className="w-full max-w-3xl rounded-xl border border-slate-700 bg-slate-900 shadow-2xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 id="setup-modal-title" className="text-base font-bold text-slate-100">
            Старт, моды и мануалы (The Centurion)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 px-5 py-5 text-sm">
          {/* Section 1: Game version & Steam mods */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <Gamepad2 className="h-4 w-4" />
              <h3>1. Версия игры и установка модов (Steam PC)</h3>
            </div>
            <p className="rounded-lg border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
              Нужна ПК-версия <strong className="text-slate-100">Steam</strong> (обычная публичная ветка{' '}
              <strong className="font-mono text-amber-300">1.9.31</strong>, без бет — игра работает на Unity 2017, поэтому старые моды совместимы). Язык игры:{' '}
              <strong className="text-slate-100">English</strong>. Держи Steam онлайн, чтобы корректно работал DBML.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {GAME_SETUP_LINKS.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between gap-1 rounded-lg border border-slate-800 bg-slate-950/60 p-3 transition hover:border-amber-500/50 hover:bg-slate-950"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100 group-hover:text-amber-200">
                      {link.title}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-amber-300" />
                  </div>
                  <p className="text-[11px] leading-snug text-slate-400">{link.note}</p>
                </a>
              ))}
            </div>
          </section>

          {/* Section 2: Manuals */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 font-semibold text-sky-300">
              <BookOpen className="h-4 w-4" />
              <h3>2. Мануалы, правила и разбор попыток</h3>
            </div>
            <div className="space-y-1.5">
              {MANUAL_LINKS.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 transition hover:border-sky-500/50 hover:bg-slate-950"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-100 group-hover:text-sky-200">
                        {link.title}
                      </span>
                      {link.badge && (
                        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                          {link.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">{link.note}</p>
                  </div>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-sky-300" />
                </a>
              ))}
            </div>

            <details className="rounded-lg border border-slate-800 bg-slate-950/50 px-3.5 py-2.5 text-xs">
              <summary className="cursor-pointer font-medium text-slate-300 hover:text-slate-100">
                Пошаговые сборники Road to Centurion (Секции 01–11) и доп. ссылки
              </summary>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {Array.from({ length: 11 }, (_, idx) => {
                  const num = String(idx + 1).padStart(2, '0');
                  return (
                    <a
                      key={num}
                      href={`https://lotsofs.github.io/KTANE/Road%20To%20Centurion%20${num}.html`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-sky-300 hover:border-sky-500/50"
                    >
                      Секция {num}
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  );
                })}
                <a
                  href="https://lotsofs.github.io/KTANE/CenturionNoNum.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-500"
                >
                  Centurion без нумерации
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                На карточке каждого модуля справа от «Мануал» есть стрелка ▾ — там свёрнуты сжатые (lookup/optimized), интерактивные и русские версии.
              </p>
            </details>
          </section>

          {/* Section 3: How a run works */}
          <section className="space-y-3">
            <h3 className="font-semibold text-emerald-300">3. Как проходит партия (4 шага)</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FIRST_RUN_STEPS.map((step, i) => (
                <div
                  key={step.title}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 p-3"
                >
                  <div className="text-xs font-semibold text-slate-100">
                    {i + 1}. {step.title}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">{step.text}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Phone & Sync note */}
          <section className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-400">
            <div className="flex items-center gap-2 font-semibold text-slate-200">
              <Smartphone className="h-4 w-4 text-emerald-400" />
              <span>Подключение с телефона и синхронизация</span>
            </div>
            <p className="mt-1.5">
              Сообщения шифруются прямо в браузере (<code className="text-slate-300">XChaCha20-Poly1305</code>) и
              ходят через публичные WSS-реле на порту 443 — без WebRTC и серверов. Ссылка-приглашение содержит
              код комнаты и пароль после знака <code className="text-slate-300">#</code>.
              Чтобы открыть локально с телефона в одном Wi-Fi, используй адрес вида{' '}
              <code className="text-amber-300">http://192.168.x.x:5173</code> из строки <code className="text-slate-300">Network:</code>{' '}
              в терминале (а не <code className="text-slate-300">localhost</code>).
            </p>
          </section>
        </div>

        <div className="flex justify-end border-t border-slate-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-4 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-white"
          >
            Понятно, к работе
          </button>
        </div>
      </div>
    </div>
  );
}
