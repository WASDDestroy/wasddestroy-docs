<script lang="ts">
// 模块级、仅存在于当前页面会话内存中的「已展示」记录。
// 不写 cookie / localStorage / sessionStorage：刷新或新开标签页都会被当作「新进入站点」，
// 于是每条公告会再提示一次；同一次访问里的站内跳转则不会重复弹出。
const shownIds = new Set<string>()
</script>

<script setup lang="ts">
import { inBrowser, useRoute, withBase } from 'vitepress'
import { useBodyScrollLock } from 'vitepress/dist/client/theme-default/composables/scroll-lock'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { announcements, type Announcement } from '../announcements'

const route = useRoute()

// 复用默认主题的滚动锁：与搜索框、移动端导航等共用同一套计数，
// 弹窗和它们叠加时不会互相把 overflow 复原错。
const isLocked = useBodyScrollLock()

const current = ref<Announcement | null>(null)
const open = ref(false)
const dialogEl = ref<HTMLElement | null>(null)

const titleId = 'vp-announcement-title'

let showTimer: ReturnType<typeof setTimeout> | undefined
let lastActive: HTMLElement | null = null

function normalizePath(path: string) {
  let normalized = path.split(/[?#]/)[0] || '/'
  if (!normalized.startsWith('/')) normalized = `/${normalized}`
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '')
  return normalized
}

function matchesPage(path: string, rule: string | RegExp) {
  if (rule instanceof RegExp) return rule.test(path)
  if (rule.endsWith('*')) {
    const prefix = normalizePath(rule.slice(0, -1))
    return path === prefix || path.startsWith(prefix === '/' ? '/' : `${prefix}/`)
  }
  return path === normalizePath(rule)
}

function pick(path: string) {
  const normalized = normalizePath(path)
  return (
    announcements.find(
      (item) =>
        !shownIds.has(item.id) &&
        (!item.pages || item.pages.some((rule) => matchesPage(normalized, rule))),
    ) ?? null
  )
}

function show(item: Announcement) {
  lastActive = document.activeElement instanceof HTMLElement ? document.activeElement : null
  current.value = item
  open.value = true
  shownIds.add(item.id)
  isLocked.value = true
  nextTick(() => dialogEl.value?.focus())
}

function close() {
  if (!open.value) return

  open.value = false
  current.value = null
  isLocked.value = false

  const restoreTo = lastActive
  lastActive = null
  if (restoreTo?.isConnected) nextTick(() => restoreTo.focus())
}

function schedule(path: string) {
  window.clearTimeout(showTimer)
  const next = pick(path)
  if (!next) return

  // 留出页面切换/首屏绘制的时间，避免弹窗和页面过渡打架。
  showTimer = window.setTimeout(() => show(next), 350)
}

function focusables(): HTMLElement[] {
  const root = dialogEl.value
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close()
    return
  }

  if (event.key !== 'Tab') return

  const items = focusables()
  if (!items.length) {
    event.preventDefault()
    return
  }

  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement

  if (event.shiftKey) {
    if (active === first || active === dialogEl.value) {
      event.preventDefault()
      last.focus()
    }
  } else if (active === last) {
    event.preventDefault()
    first.focus()
  }
}

function linkHref(href: string) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(href)) return href
  return withBase(href)
}

function isExternal(href: string) {
  return /^(?:https?:)?\/\//i.test(href)
}

watch(
  () => route.path,
  (path) => {
    if (!inBrowser) return
    window.clearTimeout(showTimer)
    if (open.value) close()
    schedule(path)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  window.clearTimeout(showTimer)
  if (open.value) isLocked.value = false
})
</script>

<template>
  <Teleport to="body">
    <Transition name="vp-announcement">
      <div v-if="open && current" class="vp-announcement" @click.self="close" @keydown="onKeydown">
        <div
          ref="dialogEl"
          class="vp-announcement__dialog"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
        >
          <button class="vp-announcement__close" type="button" aria-label="关闭公告" @click="close">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path
                d="M5 5l10 10M15 5L5 15"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
              />
            </svg>
          </button>

          <h2 :id="titleId" class="vp-announcement__title">{{ current.title }}</h2>

          <div class="vp-announcement__body">
            <p v-for="(paragraph, index) in current.body" :key="index" v-html="paragraph" />
          </div>

          <div class="vp-announcement__actions">
            <a
              v-if="current.link"
              class="vp-announcement__link"
              :href="linkHref(current.link.href)"
              :target="isExternal(current.link.href) ? '_blank' : undefined"
              :rel="isExternal(current.link.href) ? 'noopener noreferrer' : undefined"
              @click="close"
            >
              {{ current.link.text }}
            </a>
            <button class="vp-announcement__confirm" type="button" @click="close">
              {{ current.buttonText || '我知道了' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.vp-announcement {
  position: fixed;
  inset: 0;
  /* 盖住导航栏/侧边栏（10~60），但让本地搜索（100）仍然浮在最上层 */
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: var(--vp-backdrop-bg-color);
  overscroll-behavior: contain;
}

.vp-announcement__dialog {
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: min(30rem, 100%);
  max-height: min(80vh, 42rem);
  padding: 1.75rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-elv);
  box-shadow: var(--vp-shadow-4);
  outline: none;
}

.vp-announcement__close {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  color: var(--vp-c-text-2);
  transition:
    background-color 0.2s,
    color 0.2s;
}

.vp-announcement__close:hover {
  background-color: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
}

.vp-announcement__close:focus-visible,
.vp-announcement__confirm:focus-visible,
.vp-announcement__link:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.vp-announcement__title {
  margin: 0;
  padding-right: 2rem;
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-c-text-1);
}

.vp-announcement__body {
  overflow-y: auto;
  margin-top: 0.75rem;
  color: var(--vp-c-text-2);
  font-size: 0.9375rem;
  line-height: 1.75;
}

.vp-announcement__body :deep(p) {
  margin: 0.5rem 0 0;
}

.vp-announcement__body :deep(p:first-child) {
  margin-top: 0;
}

.vp-announcement__body :deep(a) {
  color: var(--vp-c-brand-1);
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.vp-announcement__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.vp-announcement__link {
  margin-right: auto;
  color: var(--vp-c-brand-1);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 2px;
  transition: color 0.2s;
}

.vp-announcement__link:hover {
  color: var(--vp-c-brand-2);
}

.vp-announcement__confirm {
  padding: 0.5rem 1.125rem;
  border: 1px solid var(--vp-button-brand-border);
  border-radius: 8px;
  background-color: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
  font-size: 0.875rem;
  font-weight: 600;
  transition:
    background-color 0.2s,
    border-color 0.2s;
}

.vp-announcement__confirm:hover {
  border-color: var(--vp-button-brand-hover-border);
  background-color: var(--vp-button-brand-hover-bg);
}

.vp-announcement__confirm:active {
  border-color: var(--vp-button-brand-active-border);
  background-color: var(--vp-button-brand-active-bg);
}

.vp-announcement-enter-active,
.vp-announcement-leave-active {
  transition: opacity 0.25s ease;
}

.vp-announcement-enter-active .vp-announcement__dialog,
.vp-announcement-leave-active .vp-announcement__dialog {
  transition:
    transform 0.25s ease,
    opacity 0.25s ease;
}

.vp-announcement-enter-from,
.vp-announcement-leave-to {
  opacity: 0;
}

.vp-announcement-enter-from .vp-announcement__dialog,
.vp-announcement-leave-to .vp-announcement__dialog {
  transform: translateY(8px) scale(0.97);
  opacity: 0;
}

@media (max-width: 480px) {
  .vp-announcement {
    padding: 1rem;
  }

  .vp-announcement__dialog {
    padding: 1.375rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .vp-announcement-enter-active,
  .vp-announcement-leave-active,
  .vp-announcement-enter-active .vp-announcement__dialog,
  .vp-announcement-leave-active .vp-announcement__dialog {
    transition: none;
  }
}
</style>
