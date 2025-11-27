# Technical Design Document

## Architecture Overview

The RAG implementation follows a serverless architecture using AWS services for scalability and reliability. The system consists of a React frontend hosted locally, a Node.js backend deployed on AWS Lambda, Amazon Kendra for document indexing and semantic search, and Amazon Bedrock with Claude 4 for response generation.

## System Components

### Frontend Layer
- **Technology**: React.js application
- **Hosting**: Local development server
- **Responsibilities**:
  - User interface for query input
  - Display of sample questions
  - Response presentation
  - Real-time interaction with backend API

### Backend Layer
- **Technology**: Node.js with AWS Lambda
- **Runtime**: Node.js 18.x
- **Responsibilities**:
  - API Gateway integration
  - Query processing and validation
  - Kendra search orchestration
  - Bedrock LLM integration
  - Response formatting

### Document Processing Layer
- **Technology**: Amazon Kendra
- **Responsibilities**:
  - Document ingestion from S3
  - Automatic content extraction
  - Vector embedding generation
  - Semantic search capabilities
  - Relevance scoring

### AI Generation Layer
- **Technology**: Amazon Bedrock with Claude 4
- **Responsibilities**:
  - Natural language understanding
  - Context-aware response generation
  - Multi-document synthesis
  - Response quality optimization

## Data Flow Architecture

```
User Query → React Frontend → API Gateway → Lambda Function → Kendra Search → Document Retrieval → Bedrock Claude 4 → Response Generation → Frontend Display
```

## AWS Services Integration

### Amazon Kendra Configuration
- **Index Type**: Enterprise Edition for advanced features
- **Data Source**: S3 bucket containing documents from ~/ea_sample_docs/rag_docs
- **Document Formats**: PDF, TXT, DOCX, HTML
- **Search Features**: Semantic search, faceted search, query suggestions

### Amazon Bedrock Integration
- **Model**: Claude 4 (anthropic.claude-3-sonnet-20240229-v1:0)
- **Configuration**: 
  - Max tokens: 4000
  - Temperature: 0.1 for consistent responses
  - Top-p: 0.9 for balanced creativity

### API Gateway Setup
- **Type**: REST API
- **Endpoints**:
  - POST /query - Process user questions
  - GET /samples - Retrieve sample questions
  - GET /health - System health check
- **CORS**: Enabled for local frontend access

## Database Design

### DynamoDB Tables

#### QueryHistory Table
- **Partition Key**: queryId (String)
- **Attributes**:
  - timestamp (Number)
  - question (String)
  - response (String)
  - kendraResults (List)
  - responseTime (Number)

#### SampleQuestions Table
- **Partition Key**: questionId (String)
- **Attributes**:
  - category (String)
  - question (String)
  - description (String)
  - active (Boolean)

## Security Considerations

### IAM Roles and Policies
- **Lambda Execution Role**: 
  - Kendra query permissions
  - Bedrock invoke permissions
  - DynamoDB read/write permissions
  - CloudWatch logging permissions

### API Security
- **Rate Limiting**: 100 requests per minute per IP
- **Input Validation**: Query length limits, content filtering
- **Error Handling**: Sanitized error responses

## Performance Optimization

### Caching Strategy
- **Kendra Results**: Cache frequent queries for 1 hour
- **Sample Questions**: Cache in frontend for session duration
- **Response Optimization**: Parallel processing of Kendra search and context preparation

### Monitoring and Logging
- **CloudWatch Metrics**: Response times, error rates, query volume
- **X-Ray Tracing**: End-to-end request tracing
- **Custom Metrics**: Kendra search accuracy, Bedrock token usage

## Deployment Architecture

### Infrastructure as Code
- **Technology**: AWS CDK (TypeScript)
- **Stacks**:
  - KendraStack: Index, data source, IAM roles
  - BackendStack: Lambda functions, API Gateway, DynamoDB
  - S3Stack: Document storage bucket

### Environment Configuration
- **Development**: Local React server + AWS backend
- **Testing**: Automated validation with sample queries
- **Production**: Scalable serverless deployment

## Integration Patterns

### Document Processing Workflow
1. Documents uploaded to S3 bucket
2. Kendra data source sync triggered
3. Automatic content extraction and indexing
4. Vector embeddings generated internally
5. Search index updated for queries

### Query Processing Workflow
1. User submits query via React frontend
2. API Gateway receives and validates request
3. Lambda function processes query
4. Kendra performs semantic search
5. Retrieved documents sent to Bedrock
6. Claude 4 generates contextual response
7. Response returned to frontend

## Error Handling and Resilience

### Retry Logic
- **Kendra Queries**: 3 retries with exponential backoff
- **Bedrock Calls**: 2 retries with circuit breaker pattern
- **DynamoDB Operations**: Built-in SDK retry logic

### Fallback Mechanisms
- **Kendra Unavailable**: Return cached results if available
- **Bedrock Unavailable**: Return raw Kendra results with formatting
- **Complete Failure**: User-friendly error message with support contact
