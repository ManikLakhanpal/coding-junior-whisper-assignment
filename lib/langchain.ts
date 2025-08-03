import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

const openAIApiKey = process.env.OPENAI_API_KEY

if (!openAIApiKey) {
  throw new Error('OPENAI_API_KEY is not set in environment variables')
}

export async function getChatCompletion(prompt: string, systemPrompt?: string) {
  const chat = new ChatOpenAI({
    temperature: 0.7,
    modelName: 'gpt-3.5-turbo',
  })

  const messages = [
    ...(systemPrompt ? [new SystemMessage(systemPrompt)] : []),
    new HumanMessage(prompt),
  ]

  const response = await chat.invoke(messages)
  return response.content
}
