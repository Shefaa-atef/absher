import { useEffect } from 'react'
import { StoreProvider } from '@/lib/store'
import { useRoute } from '@/lib/router'
import { Header, Footer } from '@/components/Header'
import { Toaster } from '@/components/ui'
import { Home } from '@/pages/Home'
import { Discover } from '@/pages/Discover'
import { HowItWorks } from '@/pages/HowItWorks'
import { Saved } from '@/pages/Saved'
import { BillDetails } from '@/pages/BillDetails'
import { Auth } from '@/pages/Auth'
import { CreateBill } from '@/pages/CreateBill'
import { Account } from '@/pages/Account'
import { Admin } from '@/pages/Admin'

function Routes() {
  const full = useRoute()
  const [path, query = ''] = full.split('?')
  const params = new URLSearchParams(query)
  const seg = path.split('/').filter(Boolean)

  let page: React.ReactNode
  let chrome = true
  switch (seg[0]) {
    case undefined:
      page = <Home />
      break
    case 'discover':
      page = <Discover />
      break
    case 'how':
      page = <HowItWorks />
      break
    case 'saved':
      page = <Saved />
      break
    case 'bill':
      page = <BillDetails id={seg[1]} />
      break
    case 'auth':
      page = <Auth next={params.get('next') ?? '/me'} />
      break
    case 'create':
      page = <CreateBill />
      chrome = false
      break
    case 'edit':
      page = <CreateBill editId={seg[1]} />
      chrome = false
      break
    case 'me':
      page = <Account tab={seg[1] ?? 'bills'} />
      break
    case 'admin':
      page = <Admin tab={seg[1] ?? 'review'} />
      chrome = false
      break
    default:
      page = <Home />
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {chrome && <Header path={path} />}
      <main className="flex-1">{page}</main>
      {chrome && seg[0] !== 'discover' && <Footer />}
    </div>
  )
}

export default function App() {
  useEffect(() => {
    document.documentElement.dir = 'rtl'
    document.documentElement.lang = 'ar'
    document.title = 'أبشر | Absher — فاتورة واحدة، فرق كبير'
  }, [])
  return (
    <StoreProvider>
      <Routes />
      <Toaster />
    </StoreProvider>
  )
}
