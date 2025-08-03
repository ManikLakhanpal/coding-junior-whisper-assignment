import { Transcriber } from '@/lib/types'

interface Props {
  transcriber: Transcriber
}

export default function Transcript({ transcriber }: Props) {
  const output = transcriber.output
  const isProcessing = transcriber.isProcessing
  const llmResponse = transcriber.llmResponse

  return (
    <section className='w-full rounded-lg border p-6 shadow-md'>
      <h2 className='text-2xl font-bold'>Transcription</h2>
      <div className='mt-4 h-36 overflow-auto'>
        {isProcessing ? (
          <div className='flex flex-col space-y-2'>
            <div className='h-4 animate-pulse rounded bg-gray-200'></div>
            <div className='h-4 animate-pulse rounded bg-gray-200'></div>
            <div className='h-4 animate-pulse rounded bg-gray-200'></div>
            <div className='h-4 animate-pulse rounded bg-gray-200'></div>
          </div>
        ) : output ? (
          <>
            <pre className='whitespace-pre-wrap'>{output.text}</pre>
            <div className='mt-6'>
              <h3 className='text-lg font-semibold'>OpenAI Response</h3>
              {llmResponse === undefined ? (
                <div className='h-4 animate-pulse rounded bg-gray-200 w-1/2 mt-2'></div>
              ) : (
                <pre className='whitespace-pre-wrap mt-2'>{llmResponse}</pre>
              )}
            </div>
          </>
        ) : (
          <p>No transcription available</p>
        )}
      </div>
    </section>
  )
}
