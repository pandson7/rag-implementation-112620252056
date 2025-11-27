const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');

const dynamodb = new DynamoDBClient({});
const TABLE_NAME = 'sample-questions-112620252056';

const sampleQuestions = [
  {
    questionId: '1',
    category: 'Architecture',
    question: 'What are the key principles of SaaS architecture design?'
  },
  {
    questionId: '2', 
    category: 'Multi-tenancy',
    question: 'How does multi-tenancy work in SaaS applications?'
  },
  {
    questionId: '3',
    category: 'Security',
    question: 'What are the main security considerations for SaaS applications?'
  },
  {
    questionId: '4',
    category: 'Scalability',
    question: 'How do you design SaaS applications for scalability?'
  },
  {
    questionId: '5',
    category: 'Data Management',
    question: 'What are the different data partitioning strategies in SaaS?'
  }
];

async function populateQuestions() {
  for (const question of sampleQuestions) {
    const command = new PutItemCommand({
      TableName: TABLE_NAME,
      Item: {
        questionId: { S: question.questionId },
        category: { S: question.category },
        question: { S: question.question }
      }
    });
    
    try {
      await dynamodb.send(command);
      console.log(`Added question: ${question.question}`);
    } catch (error) {
      console.error(`Error adding question ${question.questionId}:`, error);
    }
  }
}

populateQuestions().then(() => {
  console.log('Sample questions populated successfully');
}).catch(console.error);
