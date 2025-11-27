# RAG Implementation - AWS Architecture Diagrams

This directory contains AWS architecture diagrams for the RAG (Retrieval-Augmented Generation) implementation based on the technical design specifications.

## Generated Diagrams

### 1. Main Architecture (`rag-architecture-main.png`)
- **Purpose**: High-level overview of the RAG system architecture
- **Components**:
  - User interface with React frontend
  - API Gateway for request routing
  - Lambda function for query processing
  - Amazon Kendra for document search and indexing
  - Amazon Bedrock with Claude 4 for response generation
  - S3 for document storage
  - DynamoDB for query history
  - CloudWatch and X-Ray for monitoring

### 2. Data Flow Diagram (`rag-data-flow.png`)
- **Purpose**: Detailed step-by-step data flow through the system
- **Flow Steps**:
  1. User submits query via React UI
  2. API call to API Gateway
  3. Lambda function invocation
  4. Kendra search execution
  5. Document retrieval results
  6. Bedrock Claude 4 response generation
  7. Generated response return
  8. Query history storage in DynamoDB
  9. Response return to API Gateway
  10. Display in React frontend

### 3. Deployment Architecture (`rag-deployment-architecture.png`)
- **Purpose**: Complete deployment view with security and monitoring
- **Environment Layers**:
  - Development environment with local React server
  - AWS Cloud services organized by function
  - Security layer with IAM roles
  - Monitoring and logging infrastructure

## Architecture Highlights

### Serverless Design
- Lambda-based processing for scalability
- API Gateway for managed API endpoints
- No server management required

### AI/ML Integration
- Amazon Kendra for enterprise-grade document search
- Amazon Bedrock with Claude 4 for advanced language generation
- Semantic search capabilities with vector embeddings

### Data Storage
- S3 for document storage and Kendra data source
- DynamoDB for query history and sample questions
- Optimized for performance and cost

### Monitoring & Security
- CloudWatch for comprehensive logging
- X-Ray for distributed tracing
- IAM roles for secure service access
- Rate limiting and input validation

## File Locations
All diagrams are stored in: `~/echo-architect-artifacts/rag-implementation-112620252056/generated-diagrams/`

## Technical Specifications
- Based on design document: `~/echo-architect-artifacts/rag-implementation-112620252056/specs/design.md`
- Generated using AWS Diagram MCP Server
- PNG format for easy viewing and documentation
