import { Route, Routes } from 'react-router-dom'
import { Layout } from './Layout'
import { Admin } from './pages/Admin'
import { Dashboard } from './pages/Dashboard'
import { Help } from './pages/Help'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Moderation } from './pages/Moderation'
import { MyResources } from './pages/MyResources'
import { ResourceEdit } from './pages/ResourceEdit'
import { Register } from './pages/Register'
import { ResourceDetail } from './pages/ResourceDetail'
import { Resources } from './pages/Resources'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/aide" element={<Help />} />
        <Route path="/ressources" element={<Resources />} />
        <Route path="/r/:slug" element={<ResourceDetail />} />
        <Route path="/connexion" element={<Login />} />
        <Route path="/inscription" element={<Register />} />
        <Route path="/mon-espace" element={<Dashboard />} />
        <Route path="/mes-ressources" element={<MyResources />} />
        <Route path="/mes-ressources/:id/editer" element={<ResourceEdit />} />
        <Route path="/moderation" element={<Moderation />} />
        <Route path="/admin" element={<Admin />} />
      </Route>
    </Routes>
  )
}
