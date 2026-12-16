// Executed inside the Any Listen extension worker, using its verified installer.
module.exports = function maintain(api) {
  let busy = false
  async function check() {
    if (busy) return
    busy = true
    try {
      const list = await api.list(true)
      for (const old of [...api.state.extensions]) {
        if (old.internal || old.removed || !old.enabled || !old.publicKey) continue
        const next = list.find(item => item.id === old.id)
        if (!next || !/^https:\/\//.test(next.download_url) || api.compare(old.version, next.version) >= 0) continue
        try {
          const candidate = await api.download(next.download_url, next)
          if (candidate.id !== old.id || candidate.version !== next.version ||
              candidate.publicKey !== old.publicKey ||
              candidate.grant.some(g => !old.grant.includes(g))) {
            await api.discard(candidate.directory)
            continue
          }
          await api.update(candidate)
        } catch (e) {
          console.warn('听屿扩展更新失败', old.id, e.message)
        }
      }
    } catch (e) {
      console.warn('听屿扩展目录暂不可用', e.message)
    } finally { busy = false }
  }
  return check
}
