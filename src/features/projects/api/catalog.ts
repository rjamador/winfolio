import { GITHUB_USERNAME, OLD_PORTFOLIO_URL, SITE_URL } from '../../../lib/config.ts'
import type { Locale } from '../../../providers/settings.ts'

type ProjectPage = {
  id: string
  tech: string[]
  description: Record<Locale, string>
  detail: Record<Locale, string>
  demo?: string
  npm?: string
}

/** Editorial copy and links for projects with a public repository. */
export const PROJECT_PAGES: ProjectPage[] = [
  {
    id: 'winfolio',
    tech: ['TypeScript', 'React', 'Vite', 'Tailwind CSS'],
    demo: SITE_URL,
    description: {
      en: 'A Windows 95–inspired portfolio with draggable windows, a Start menu, and English and Spanish interfaces.',
      es: 'Un portafolio inspirado en Windows 95 con ventanas arrastrables, menú Inicio e interfaz en inglés y español.',
    },
    detail: {
      en: 'I built Winfolio as a desktop on the web. Each window has a shareable address, and the mobile layout switches to a swipeable carousel. The public pages include readable HTML and navigation before the desktop starts.',
      es: 'Construí Winfolio como un escritorio en la web. Cada ventana tiene una dirección para compartir y el diseño móvil usa un carrusel deslizable. Las páginas públicas incluyen contenido legible y navegación antes de que arranque el escritorio.',
    },
  },
  {
    id: 'oceanic-ui',
    tech: ['TypeScript', 'React', 'CSS'],
    demo: 'https://oceanic-ui.netlify.app/',
    npm: 'https://www.npmjs.com/package/oceanic-ui',
    description: {
      en: 'A React component library inspired by the Ocean theme from Java Swing, with precompiled CSS and TypeScript types.',
      es: 'Una biblioteca de componentes React inspirada en el tema Ocean de Java Swing, con CSS precompilado y tipos de TypeScript.',
    },
    detail: {
      en: 'I built the library around the look of Swing’s blue Metal theme. The component gallery shows how the controls look and behave, and the published package provides the styles and type definitions needed to use them in a React app.',
      es: 'Diseñé la biblioteca a partir del tema azul Metal de Swing. La galería permite ver y probar los controles. El paquete publicado incluye los estilos y las definiciones de tipos para usarlos en una aplicación React.',
    },
  },
  {
    id: 'Starpay',
    tech: ['TypeScript', 'Angular'],
    demo: 'https://starpay-six.vercel.app',
    description: {
      en: 'An Angular web application for the Starpay payments project.',
      es: 'Una aplicación web en Angular para el proyecto de pagos Starpay.',
    },
    detail: {
      en: 'The repository contains the TypeScript frontend and Angular CLI configuration. The published build is available to explore in the browser, and the README explains how to run a local development server.',
      es: 'El repositorio contiene la interfaz en TypeScript y la configuración de Angular CLI. Podés explorar la aplicación publicada en el navegador o consultar el README para ejecutarla localmente.',
    },
  },
  {
    id: 'old-portfolio',
    tech: ['TypeScript', 'React', 'Vite'],
    demo: OLD_PORTFOLIO_URL,
    description: {
      en: 'A Windows 95 desktop portfolio built with React, preserved as an earlier version of my personal site.',
      es: 'Un portafolio de escritorio al estilo de Windows 95 hecho con React, conservado como una versión anterior de mi sitio personal.',
    },
    detail: {
      en: 'The earlier site remains available as a standalone demo. The source repository shows the React and Vite implementation behind that version of the desktop interface.',
      es: 'El sitio anterior sigue disponible como demo independiente. El repositorio muestra la implementación con React y Vite que usé en esa versión del escritorio.',
    },
  },
  {
    id: 'GymCheck',
    tech: ['Kotlin', 'PHP', 'MySQL'],
    description: {
      en: 'An Android project for gym memberships, subscriptions, and a product catalog, built as a three-person university project.',
      es: 'Una aplicación Android para membresías, suscripciones y catálogo de productos de gimnasio, desarrollada en equipo como proyecto universitario.',
    },
    detail: {
      en: 'I worked with Allan Silva and Marcelo Rivera. The repository contains the Kotlin app, PHP API, and SQL schema. Its README documents member and administrator workflows and the local setup.',
      es: 'Trabajé con Allan Silva y Marcelo Rivera. El repositorio incluye la aplicación en Kotlin, la API en PHP y el esquema SQL. El README documenta los flujos de miembros y administradores y cómo ejecutar el proyecto.',
    },
  },
  {
    id: 'Coinflow',
    tech: ['TypeScript', 'Expo'],
    description: {
      en: 'A mobile application project built in TypeScript with Expo.',
      es: 'Un proyecto de aplicación móvil desarrollado en TypeScript con Expo.',
    },
    detail: {
      en: 'The repository includes the app source and the instructions for starting the Expo development server to run it locally.',
      es: 'El repositorio incluye el código de la aplicación y las instrucciones para iniciar el servidor de desarrollo de Expo y probarla localmente.',
    },
  },
  {
    id: 'GestorCitas',
    tech: ['Visual Basic .NET'],
    description: {
      en: 'A Visual Basic .NET project for managing appointments.',
      es: 'Un proyecto en Visual Basic .NET para gestionar citas.',
    },
    detail: {
      en: 'The Visual Studio solution separates application logic, the domain, and infrastructure into distinct projects. The repository shows how the appointment application is organized.',
      es: 'La solución de Visual Studio separa la lógica de aplicación, el dominio y la infraestructura en proyectos distintos. El repositorio muestra cómo está organizada la aplicación de citas.',
    },
  },
  {
    id: 'Perfumeria',
    tech: ['Visual Basic .NET'],
    description: {
      en: 'A Visual Basic .NET application project for a perfume store.',
      es: 'Un proyecto de aplicación en Visual Basic .NET para una perfumería.',
    },
    detail: {
      en: 'The repository contains a layered Visual Studio solution with separate application, domain, and infrastructure projects.',
      es: 'El repositorio contiene una solución de Visual Studio organizada en capas, con proyectos separados para aplicación, dominio e infraestructura.',
    },
  },
  {
    id: 'Programatic',
    tech: ['Java', 'Ant', 'NetBeans'],
    description: {
      en: 'A Java multimedia applications project with lesson materials and a NetBeans build.',
      es: 'Un proyecto Java de aplicaciones multimedia con materiales de lecciones y configuración para NetBeans.',
    },
    detail: {
      en: 'The repository includes the Java source, lesson files, and an Ant build configuration. It can be explored through the source and the materials in the Lessons folder.',
      es: 'El repositorio incluye el código Java, los archivos de las lecciones y una configuración de compilación con Ant. Podés explorar tanto el código como los materiales de la carpeta Lessons.',
    },
  },
]

export const FEATURED_PROJECT_IDS = ['winfolio', 'oceanic-ui', 'Starpay', 'old-portfolio']

export function projectPage(id: string) {
  return PROJECT_PAGES.find((project) => project.id === id)
}

export function projectSource(id: string) {
  return `https://github.com/${GITHUB_USERNAME}/${id}`
}
