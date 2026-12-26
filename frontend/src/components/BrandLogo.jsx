import React from 'react'

const LOGO_ASSETS = {
  primary: '/trustmesh-logo.svg',
  dark: '/trustmesh-logo-dark.svg',
  compact: '/trustmesh-logo-compact.svg',
  icon: '/trustmesh-icon.svg',
  mono: '/trustmesh-logo-monochrome.svg',
}

export default function BrandLogo({ variant = 'primary', className = '', alt = 'TRUSTMESH AI' }) {
  const source = LOGO_ASSETS[variant] ?? LOGO_ASSETS.primary
  return <img className={['tm-brand-logo', className].filter(Boolean).join(' ')} src={source} alt={alt} draggable="false" />
}
