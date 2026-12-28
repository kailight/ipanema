/** JSON text content for a successful MCP tool call. */
export const mcpTextResult = (value: unknown) => ({
  content: [
    {
      type: 'text' as const,
      text: JSON.stringify(value, null, 2),
    },
  ],
})

/** Plain-text error content for a failed MCP tool call. */
export const mcpErrorResult = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)

  return {
    content: [
      {
        type: 'text' as const,
        text: message,
      },
    ],
    isError: true,
  }
}
