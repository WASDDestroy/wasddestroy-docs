/**
 * 公告弹窗的内容与触发规则。
 *
 * 行为约定：
 * - 只在浏览器端、页面挂载后弹出，不进 cookie，也不写 localStorage / sessionStorage。
 *   「已展示」状态只保存在当前页面会话的内存里（见 AnnouncementModal.vue），
 *   刷新页面、新开标签页都会被视作「新进入站点」，会再次提示一次。
 * - 同一次站点访问中，同一条公告（按 id 去重）最多出现一次；
 *   在站内跳转、返回都不会重复打扰。
 * - 公告挂在哪个页面由 pages 决定；省略 pages 表示站内所有页面都会弹。
 */

export interface AnnouncementLink {
  text: string
  href: string
}

export interface Announcement {
  /** 唯一标识，用于本次访问内的去重；改内容时建议同时改 id */
  id: string
  title: string
  /**
   * 正文，每个元素渲染为一个段落。
   * 允许内联 HTML（<a>、<strong>、<code>、<br> 等），内容来自本地配置，不经过用户输入。
   */
  body: string[]
  /** 主按钮文案，默认「我知道了」 */
  buttonText?: string
  /** 可选：主按钮左侧的详情链接 */
  link?: AnnouncementLink
  /**
   * 生效页面。省略表示所有页面；支持三种写法：
   * - 精确路径：'/tb710fu-doc/generic/updatelog'
   * - 前缀通配：'/tb710fu-doc/*'（匹配该目录下所有页面）
   * - 正则：/^\/lenovo\/mtk_tb\d+/
   */
  pages?: Array<string | RegExp>
}

export const announcements: Announcement[] = [
  // 示例：进入 TB710FU 文档任意页面时提示一次更新日志。
  // 复制下面这段、取消注释并改成自己的内容即可启用。
  //
  // {
  //   id: 'tb710fu-updatelog-2026-12',
  //   title: 'TB710FU 文档已更新',
  //   body: [
  //     '本次更新补充了 <strong>救砖流程</strong> 与常见报错的排查步骤。',
  //     '遇到问题可先查阅更新日志，再到问题反馈页留言。',
  //   ],
  //   buttonText: '知道了',
  //   link: { text: '查看更新日志', href: '/tb710fu-doc/generic/updatelog' },
  //   pages: ['/tb710fu-doc/*'],
  // },
  {
    id: 'without-unlock-deprecation-notice',
    title: '已弃用免解锁板块',
    body: [
      '考量维护成本，本站不再更新免解锁刷机相关说明。',
      '你现在查看的内容已经过时，不要再继续跟随操作。优先考虑解锁刷机。',
    ],
    buttonText: '知道了',
    pages: ['/tb710fu-doc/without_unlock/*'],
  },
]
