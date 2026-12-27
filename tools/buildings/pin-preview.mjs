/** 只让当前测试页保留启动时的代码，避免其他模块热更新把试玩中的页面切回标题。 */
export async function pinPreview(page) {
  await page.routeWebSocket(/^ws:\/\/127\.0\.0\.1:5177\/(\?|$)/, (socket) => {
    const dev = socket.connectToServer()
    dev.onMessage((message) => {
      if (typeof message === 'string' && message.startsWith('{')) {
        const { type } = JSON.parse(message)
        if (type === 'full-reload' || type === 'update') return
      }
      socket.send(message)
    })
  })
}
