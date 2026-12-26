import React from 'react'

const baseUrl = import.meta.env.BASE_URL
const LOGO_ASSETS = {
  primary: `${baseUrl}trustmesh-logo.svg`,
  dark: `${baseUrl}trustmesh-logo-dark.svg`,
  compact: `${baseUrl}trustmesh-logo-compact.svg`,
  icon: `${baseUrl}trustmesh-icon.svg`,
  mono: `${baseUrl}trustmesh-logo-monochrome.svg`,
}

export default function BrandLogo({ variant = 'primary', className = '', alt = 'TRUSTMESH AI' }) {
  const source = LOGO_ASSETS[variant] ?? LOGO_ASSETS.primary
  return <img className={['tm-brand-logo', className].filter(Boolean).join(' ')} src={source} alt={alt} draggable="false" />
}
