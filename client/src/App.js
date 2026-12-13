import './App.css'
import '@fontsource-variable/noto-sans'

import 'swiper/css'
import 'swiper/css/navigation'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation } from 'swiper/modules'

import { createTheme, ThemeProvider } from '@mui/material'

import { useCallback, useEffect, useState } from 'react'

import { getData, setBooking } from './api'
import Loader from './Loader'
import ConfirmDialog from './ConfirmDialog'
import GiftCard from './GiftCard'

// Only slides this close to the visible one render their card; the rest stay
// empty, so memory use on iOS does not grow with the length of the list.
const RENDER_RANGE = 2

const theme = createTheme({
  typography: {
    fontFamily: ['Noto Sans Variable'],
  },
  palette: {
    primary: {
      light: '#ECFFE6',
      main: '#399918',
      dark: '#266c0e',
      contrastText: '#fff',
    },
  },
})

const hideReservation =
  new URLSearchParams(window.location.search).get('reservation') === 'hide'

function App({ isPWA }) {
  const [data, setData] = useState([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [reseration, setReseration] = useState({
    state: 'NONE',
    pageId: '',
  })

  useEffect(() => {
    let loading = false

    async function load() {
      if (loading) {
        return
      }
      loading = true
      try {
        setData(await getData())
      } finally {
        loading = false
      }
    }

    // In the installed app, refresh the list in place when it comes back to
    // the foreground. Do not clear it first: rebuilding every card (and
    // decoding every image) on each app switch exhausts memory on iOS.
    function onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        load().catch(() => {})
      }
    }

    if (isPWA) {
      document.addEventListener('visibilitychange', onVisibilityChange)
    }

    load()

    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [isPWA])

  const openConfirm = useCallback(
    (pageId) => setReseration({ state: 'WAITING_FOR_NAME', pageId }),
    []
  )
  const closeConfirm = useCallback(
    () => setReseration({ state: 'NONE', pageId: '' }),
    []
  )

  const reserationSubmit = useCallback(
    async (event) => {
      event.preventDefault()
      const formData = new FormData(event.currentTarget)
      const booker = Object.fromEntries(formData.entries()).name

      if (booker) {
        setReseration({ state: 'PROCESSING', pageId: reseration.pageId })

        await setBooking(reseration.pageId, booker)

        setData(
          data.map((item) =>
            item.id !== reseration.pageId
              ? item
              : {
                  ...item,
                  isBooked: true,
                }
          )
        )

        setReseration({ state: 'NONE', pageId: '' })
      }
    },
    [data, reseration]
  )

  return (
    <div className="App">
      <ThemeProvider theme={theme}>
        <ConfirmDialog
          open={reseration.state !== 'NONE'}
          processing={reseration.state === 'PROCESSING'}
          onCancel={closeConfirm}
          onSubmit={reserationSubmit}
        />
        {data.length === 0 ? (
          <Loader />
        ) : (
          <Swiper
            modules={[Navigation]}
            slidesPerView={'auto'}
            navigation
            centeredSlides={true}
            keyboard={{
              enabled: true,
            }}
            className="App-Swiper"
            onActiveIndexChange={(swiper) => setActiveIndex(swiper.activeIndex)}
          >
            {data.map((item, index) => (
              <SwiperSlide key={item.id} className="App-SwiperSlide">
                {Math.abs(index - activeIndex) <= RENDER_RANGE ? (
                  <GiftCard
                    data={item}
                    hideReservation={hideReservation}
                    onBooking={() => openConfirm(item.id)}
                  />
                ) : null}
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </ThemeProvider>
    </div>
  )
}

export default App
