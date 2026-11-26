import { RouterProvider } from 'react-router-dom'
import { ErrorBoundary } from './shared/components/ErrorBoundary'
import { router } from './app/routes'

function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  )
}

export default App
