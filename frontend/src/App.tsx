import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { SessionProvider } from './lib/session'
import { Home } from './pages/Home'
import { Placeholder } from './pages/Placeholder'
import { AdminReview } from './pages/vendors/AdminReview'
import { MyBusiness } from './pages/vendors/MyBusiness'
import { VendorDetail } from './pages/vendors/VendorDetail'
import { VendorDirectory } from './pages/vendors/VendorDirectory'

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            {/* Phase 2 — vendors */}
            <Route path="vendors" element={<VendorDirectory />} />
            <Route path="vendors/:id" element={<VendorDetail />} />
            <Route path="vendor/profile" element={<MyBusiness />} />
            <Route path="admin/vendors" element={<AdminReview />} />
            {/* Phase 3 — events and bookings */}
            <Route path="events" element={<Placeholder phase="3" title="Events" />} />
            <Route path="events/:id" element={<Placeholder phase="3" title="Event" />} />
            <Route path="bookings" element={<Placeholder phase="3" title="Bookings" />} />
            {/* Phase 4 — payments and notifications */}
            <Route path="payments" element={<Placeholder phase="4" title="Payments" />} />
            <Route path="notifications" element={<Placeholder phase="4" title="Inbox" />} />
            {/* Phase 5 — guests */}
            <Route path="events/:id/guests" element={<Placeholder phase="5" title="Guests" />} />
            <Route path="*" element={<Placeholder phase="—" title="Not found" />} />
          </Route>
          {/* Phase 5 — public RSVP page, no app chrome */}
          <Route path="invite/:token" element={<Placeholder phase="5" title="Invitation" />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  )
}
