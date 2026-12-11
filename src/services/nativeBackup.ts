import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export const isNativeBackup = Capacitor.isNativePlatform()
export async function shareBackup(name: string, text: string) {
  const path = `backups/${Date.now()}-${name}`
  const file = await Filesystem.writeFile({ path, data: text, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true })
  await Share.share({ title: '健康記録のバックアップ', files: [file.uri], dialogTitle: '保存先・共有先を選択' })
}
