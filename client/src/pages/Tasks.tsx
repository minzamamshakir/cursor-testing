import { useQuery } from '@tanstack/react-query'
import { http } from '../api/http'

export default function TasksPage() {
  const { data } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => (await http.get('/tasks')).data,
  })

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Tasks</h1>
      <ul className="grid gap-3">
        {data?.map((t: any) => (
          <li key={t._id} className="rounded border bg-white p-4">
            <div className="font-medium">{t.title}</div>
            <div className="text-sm text-slate-600">{t.type} • Reward: {t.rewardTokens}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}