const toolDefinitions = [
  {
    name: 'retrieve_passages',
    description:
      'Search the uploaded documents and retrieve the most relevant text passages for a given query. Always call this first before answering.',
    parameters: {
      query: { type: 'string', description: 'The search query to find relevant passages' },
      topK: { type: 'number', description: 'Number of passages to retrieve (default 5)' },
    },
    required: ['query'],
  },
  {
    name: 'get_document_metadata',
    description: 'Get a list of all uploaded documents and their metadata (filename, type, chunk count).',
    parameters: {},
    required: [],
  },
  {
    name: 'quote_evidence',
    description: 'Extract and return a direct quote from a specific retrieved passage to support a claim.',
    parameters: {
      passageId: { type: 'string', description: 'The chunk ID of the passage to quote' },
      claim: { type: 'string', description: 'The claim this quote supports' },
    },
    required: ['passageId', 'claim'],
  },
];

module.exports = toolDefinitions;