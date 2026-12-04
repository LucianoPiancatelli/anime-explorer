import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import './index.css'
import RootLayout from './layouts/RootLayout.jsx'
import DetailPage from './pages/DetailPage.jsx'
import ExplorePage from './pages/ExplorePage.jsx'
import MyListPage from './pages/MyListPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

// Data router (instead of <BrowserRouter>) so <ScrollRestoration /> can restore the scroll on Back.
const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <ExplorePage /> },
      { path: 'mi-lista', element: <MyListPage /> },
      { path: ':type/:id', element: <DetailPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
