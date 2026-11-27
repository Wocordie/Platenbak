import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import App from './App'

it('renders the app shell with tab bar and collection page', () => {
  render(<App />)

  const collectionTab = screen.getByRole('link', { name: 'Collection' })
  expect(collectionTab.getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('link', { name: 'Add' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy()

  expect(screen.getByRole('heading', { name: 'Collection' })).toBeTruthy()
})
