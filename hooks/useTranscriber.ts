import { useCallback, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import { useWorker } from '@/hooks/useWorker'

import { Transcriber, TranscriberData } from '@/lib/types'

export function useTranscriber(): Transcriber {
  const [output, setOutput] = useState<TranscriberData | undefined>()
  const [llmResponse, setLlmResponse] = useState<string | undefined>()
  const [isProcessing, setIsProcessing] = useState(false)
  const [isModelLoading, setIsModelLoading] = useState(false)
  const [modelLoadingProgress, setModelLoadingProgress] = useState(0)
  const [ttsStatus, setTtsStatus] = useState<'idle'|'speaking'|'done'|'error'>('idle')
  const [timings, setTimings] = useState<any>({})
  const ttsUtteranceRef = useRef<SpeechSynthesisUtterance|null>(null)

  const webWorker = useWorker(event => {
    const message = event.data

    switch (message.status) {
      case 'progress':
        setModelLoadingProgress(message.progress)
        break
      case 'update':
        break
      case 'complete': {
        setOutput(message.data)
        setIsProcessing(false)
        setTimings((t: any) => ({...t, sttEnd: performance.now()}))
          setTimings((t: any) => ({...t, llmStart: performance.now()}))
              setTimings((t: any) => ({...t, llmEnd: performance.now()}))
                setTimings((t: any) => ({...t, ttsStart: performance.now()}))
        // Call OpenAI endpoint with transcript
        if (message.data && message.data.text) {
          setLlmResponse(undefined)
          setTimings((t: any) => ({...t, llmStart: performance.now()}))
          axios.post('/api/chat', { prompt: message.data.text })
            .then(res => {
              setTimings((t: any) => ({...t, llmEnd: performance.now()}))
              setLlmResponse(res.data.result)
              // TTS
              if (res.data.result) {
                setTimings((t: any) => ({...t, ttsStart: performance.now()}))
                speakTTS(res.data.result)
              }
            })
            .catch(() => {
              setLlmResponse('Error getting response from OpenAI')
              setTtsStatus('error')
            })
        }
        break
      }
      case 'initiate':
        setIsModelLoading(true)
        break
      case 'ready':
        setIsModelLoading(false)
        break
      case 'error':
        setIsProcessing(false)
        break
      case 'done':
        break
      default:
        break
    }
  })

  const onInputChange = useCallback(() => {
    setOutput(undefined)
    setLlmResponse(undefined)
    setTtsStatus('idle')
    setTimings({})
    if (ttsUtteranceRef.current) {
      window.speechSynthesis.cancel()
      ttsUtteranceRef.current = null
    }
  }, [])

  const start = useCallback(
    async (audioData: AudioBuffer | undefined) => {
      if (audioData) {
        setOutput(undefined)
        setLlmResponse(undefined)
        setTtsStatus('idle')
        setTimings({ sttStart: performance.now() })
        if (ttsUtteranceRef.current) {
          window.speechSynthesis.cancel()
          ttsUtteranceRef.current = null
        }

        let audio
        if (audioData.numberOfChannels === 2) {
          const SCALING_FACTOR = Math.sqrt(2)
          const left = audioData.getChannelData(0)
          const right = audioData.getChannelData(1)
          audio = new Float32Array(left.length)
          for (let i = 0; i < audioData.length; ++i) {
            audio[i] = (SCALING_FACTOR * (left[i] + right[i])) / 2
          }
        } else {
          audio = audioData.getChannelData(0)
        }
        setIsProcessing(true)
        webWorker?.postMessage({ audio })
      }
    },
    [webWorker]
  )

  // TTS using Web Speech API
  const speakTTS = (text: string) => {
    if (!('speechSynthesis' in window)) {
      setTtsStatus('error')
      return
    }
    setTtsStatus('speaking')
    const utter = new window.SpeechSynthesisUtterance(text)
    ttsUtteranceRef.current = utter
    utter.onend = () => {
      setTtsStatus('done')
      setTimings((t: any) => ({...t, ttsEnd: performance.now(), playbackStart: performance.now()}))
    }
    utter.onerror = () => {
      setTtsStatus('error')
    }
    window.speechSynthesis.speak(utter)
  }

  const transcriber = useMemo(() => {
    return {
      onInputChange,
      isProcessing,
      isModelLoading,
      modelLoadingProgress,
      start,
      output,
      llmResponse,
      ttsStatus,
      timings
    }
  }, [
    onInputChange,
    isProcessing,
    isModelLoading,
    modelLoadingProgress,
    start,
    output,
    llmResponse,
    ttsStatus,
    timings
  ])

  return transcriber
}
