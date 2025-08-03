import { useCallback, useMemo, useState } from 'react'
import axios from 'axios'
import { useWorker } from '@/hooks/useWorker'

import { Transcriber, TranscriberData } from '@/lib/types'

export function useTranscriber(): Transcriber {
  const [output, setOutput] = useState<TranscriberData | undefined>()
  const [llmResponse, setLlmResponse] = useState<string | undefined>()
  const [isProcessing, setIsProcessing] = useState(false)
  const [isModelLoading, setIsModelLoading] = useState(false)
  const [modelLoadingProgress, setModelLoadingProgress] = useState(0)

  const webWorker = useWorker(event => {
    const message = event.data

    switch (message.status) {
      case 'progress':
        setModelLoadingProgress(message.progress)
        break
      case 'update':
        break
      case 'complete':
        setOutput(message.data)
        setIsProcessing(false)
        // Call OpenAI endpoint with transcript
        if (message.data && message.data.text) {
          setLlmResponse(undefined)
          axios.post('/api/chat', { prompt: message.data.text })
            .then(res => {
              setLlmResponse(res.data.result)
            })
            .catch(() => {
              setLlmResponse('Error getting response from OpenAI')
            })
        }
        break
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
  }, [])

  const start = useCallback(
    async (audioData: AudioBuffer | undefined) => {
      if (audioData) {
        setOutput(undefined)
        setIsProcessing(true)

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
          // If the audio is not stereo, we can just use the first channel:
          audio = audioData.getChannelData(0)
        }

        webWorker?.postMessage({ audio })
      }
    },
    [webWorker]
  )

  const transcriber = useMemo(() => {
    return {
      onInputChange,
      isProcessing,
      isModelLoading,
      modelLoadingProgress,
      start,
      output,
      llmResponse
    }
  }, [
    onInputChange,
    isProcessing,
    isModelLoading,
    modelLoadingProgress,
    start,
    output,
    llmResponse
  ])

  return transcriber
}
