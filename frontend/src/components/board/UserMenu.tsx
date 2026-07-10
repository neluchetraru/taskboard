import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api, clearToken } from '@/lib/api'
import type { User } from '@/types/api'

export default function UserMenu({ user }: { user: User }) {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [avatarVersion, setAvatarVersion] = useState(0)
  const [avatarFailed, setAvatarFailed] = useState(false)

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const uploadAvatar = async (file: File) => {
    const formData = new FormData()
    formData.append('avatar', file)
    try {
      await api('/api/users/me/avatar', { method: 'POST', formData })
      setAvatarFailed(false)
      setAvatarVersion((version) => version + 1)
    } catch {
      // keep the previous avatar on failure
    }
  }

  const logout = async () => {
    try {
      await api('/api/users/logout', { method: 'POST' })
    } finally {
      clearToken()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="flex items-center gap-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void uploadAvatar(file)
          event.target.value = ''
        }}
      />
      <button
        type="button"
        title="Change avatar"
        onClick={() => fileInputRef.current?.click()}
        className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-zinc-200 text-sm font-semibold text-zinc-600 ring-1 ring-zinc-300 hover:ring-zinc-400"
      >
        {avatarFailed ? (
          initials
        ) : (
          <img
            src={`/api/users/${user._id}/avatar?v=${avatarVersion}`}
            alt=""
            className="size-full object-cover"
            onError={() => setAvatarFailed(true)}
          />
        )}
      </button>
      <span className="hidden text-sm font-medium text-zinc-700 sm:block">{user.name}</span>
      <Button variant="outline" size="sm" onClick={() => void logout()}>
        <LogOut className="mr-1.5 size-4" />
        Log out
      </Button>
    </div>
  )
}
