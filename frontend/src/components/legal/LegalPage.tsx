import type { ReactNode } from 'react'

// Shared values for the legal pages: change them here, both pages follow.
export const CONTACT_EMAIL = "support@magic-dle.com"
export const APP_NAME = "MagicDle"

type LegalPageProps = {
    title: string
    lastUpdated: string // shown as-is, e.g. "30 November 2026"
    children: ReactNode
}

// Long-form text layout. The [&_h2]-style classes style every h2/p/ul/li inside,
// so the pages themselves stay plain HTML.
export function LegalPage({ title, lastUpdated, children }: LegalPageProps) {
    return (
        <article className="max-w-3xl w-full py-8 flex flex-col gap-3 leading-relaxed
            [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:mt-6
            [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mt-3
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1
            [&_a]:link">
            <h1 className="text-4xl font-bold">{title}</h1>
            <p className="opacity-70">Last updated: {lastUpdated}</p>
            {children}
        </article>
    )
}
