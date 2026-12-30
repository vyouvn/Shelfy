import Navbar from '@/components/Navbar'
import { requireUser } from '@/utils/supabase/require-user'
import Username from '@/components/Username'
import SidePanel from '@/components/SidePanel'

export default async function Dashboard() {
  // Redirect visitors to /auth/login if they are not signed in.
  const { supabase } = await requireUser()
  const { data: auth } = await supabase.auth.getClaims()
  const userId = auth!.claims.sub

  // today's date in your timezone, as YYYY-MM-DD
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
  }).format(new Date())
  const [year, month] = today.split('-').map(Number)

  // first day of a month; monthIndex 0 = January, and overflow rolls over
  const firstOf = (y: number, monthIndex: number) =>
    new Date(Date.UTC(y, monthIndex, 1)).toISOString().slice(0, 10)

  const owned = () =>
    supabase
      .from('user_books')
      .select('book_id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('owned', true)

  const bought = (from: string, before: string) =>
    owned().gte('purchase_date', from).lt('purchase_date', before)

  const results = await Promise.all([
    owned(),
    bought(firstOf(year, month - 1), firstOf(year, month)),     // this month
    bought(firstOf(year, month - 2), firstOf(year, month - 1)), // last month
    bought(firstOf(year, 0), firstOf(year + 1, 0)),             // this year
    bought(firstOf(year - 1, 0), firstOf(year, 0)),             // last year
  ])

  results.forEach(({ error }) => error && console.error(error.message))

  const [total, thisMonth, lastMonth, thisYear, lastYear] = results.map(
    (r) => r.count ?? '—'
  )

  const { count, error } = await supabase
    .from('user_books')
    .select('book_id', { count: 'exact', head: true })
    .eq('user_id', auth!.claims.sub)

  if (error) console.error(error.message)

  return (
    <main>
      <Navbar />
      <div className="flex items-center justify-center mb-8">
        <div className="w-full min-w-0 max-w-5xl my-6">
          <div className="font-[--noto-serif] text-3xl font-bold mb-8">Good morning, <span className="link link-primary link-hover"><Username /></span>!</div>
          <div className="flex gap-8">
            <div className="stats stats-vertical lg:stats-horizontal border-2 border-base-content/10 rounded-lg">
              <div className="stat place-items-center">
                <div className="stat-figure text-secondary">
                  <svg xmlns="http://www.w3.org/2000/svg" width={32} height={32} viewBox="0 0 24 24">
                    <path fill="currentColor" d="M9 3h2v18H9zm11.71 17.23l-3.8-8.15l-3.81-8.16l-.9.42l-.91.43l3.8 8.15l3.81 8.16l.9-.42zM6 3h2v18H6zM3 3h2v18H3z"></path>
                  </svg>
                </div>
                <div className="stat-title">Books Owned</div>
                <div className="stat-value">{total}</div>
                <div className="stat-desc">In my library</div>
              </div>

              <div className="stat">
                <div className="stat-figure text-secondary">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    className="inline-block h-8 w-8 stroke-current"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                    ></path>
                  </svg>
                </div>
                <div className="stat-title">Purchased This Month</div>
                <div className="stat-value">{thisMonth}</div>
                <div className="stat-desc">{lastMonth} last month</div>
              </div>

              <div className="stat">
                <div className="stat-figure text-secondary">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    className="inline-block h-8 w-8 stroke-current"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                    ></path>
                  </svg>
                </div>
                <div className="stat-title">Purchased This Year</div>
                <div className="stat-value">{thisYear}</div>
                <div className="stat-desc">{lastYear} last year</div>
              </div>

              <div className="stat">
                <div className="stat-figure text-secondary">
                  <svg xmlns="http://www.w3.org/2000/svg" width={32} height={32} viewBox="0 0 24 24">
                  	<g fill="none">
                  		<path fill="currentColor" d="M1.69 12a10.31 10.31 0 1 0 20.62 0a10.31 10.31 0 0 0-20.62 0" opacity={0.2}></path>
                  		<path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6.93 16.47V6.63m7.2 12.24v-6.5m-2.33 4.1l-2.78-4.43M7 6.63h2.52a2.7 2.7 0 1 1 0 5.41H7m7.19.34h2.1a1.75 1.75 0 0 1 0 3.5h-2.1"></path>
                  		<path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M1.7 12a10.31 10.31 0 1 1 20.61 0A10.31 10.31 0 0 1 1.7 12"></path>
                  	</g>
                  </svg>
                </div>
                <div className="stat-title">Total Spent</div>
                <div className="stat-value">1,200K</div>
                <div className="stat-desc">↘︎ 90 (14%)</div>
              </div>
            </div>
          </div>

          <div className="text-2xl font-bold font-serif mt-8 mb-8">My To-be Read</div>
        </div>
        <SidePanel/>
      </div>

    </main>
  )
}
