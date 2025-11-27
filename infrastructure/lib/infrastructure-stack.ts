import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as kendra from 'aws-cdk-lib/aws-kendra';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export class RagImplementationStack112620252056 extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '112620252056';

    // S3 bucket for documents
    const documentsBucket = new s3.Bucket(this, `DocumentsBucket${suffix}`, {
      bucketName: `rag-documents-${suffix}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
        allowedOrigins: ['*'],
        allowedHeaders: ['*'],
      }]
    });

    // Kendra service role
    const kendraRole = new iam.Role(this, `KendraRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('kendra.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('CloudWatchLogsFullAccess')
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:ListBucket'],
              resources: [documentsBucket.bucketArn, `${documentsBucket.bucketArn}/*`]
            })
          ]
        })
      }
    });

    // Kendra index
    const kendraIndex = new kendra.CfnIndex(this, `KendraIndex${suffix}`, {
      name: `rag-index-${suffix}`,
      edition: 'DEVELOPER_EDITION',
      roleArn: kendraRole.roleArn,
      description: 'RAG implementation document index'
    });

    // Kendra data source
    const kendraDataSource = new kendra.CfnDataSource(this, `KendraDataSource${suffix}`, {
      indexId: kendraIndex.attrId,
      name: `rag-datasource-${suffix}`,
      type: 'S3',
      dataSourceConfiguration: {
        s3Configuration: {
          bucketName: documentsBucket.bucketName
        }
      },
      roleArn: kendraRole.roleArn
    });

    kendraDataSource.addDependency(kendraIndex);

    // DynamoDB tables
    const queryHistoryTable = new dynamodb.Table(this, `QueryHistoryTable${suffix}`, {
      tableName: `query-history-${suffix}`,
      partitionKey: { name: 'queryId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    const sampleQuestionsTable = new dynamodb.Table(this, `SampleQuestionsTable${suffix}`, {
      tableName: `sample-questions-${suffix}`,
      partitionKey: { name: 'questionId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY
    });

    // Lambda execution role
    const lambdaRole = new iam.Role(this, `LambdaRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')
      ],
      inlinePolicies: {
        KendraAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['kendra:Retrieve', 'kendra:Query'],
              resources: [kendraIndex.attrArn]
            })
          ]
        }),
        BedrockAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['bedrock:InvokeModel'],
              resources: ['arn:aws:bedrock:*::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0']
            })
          ]
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['dynamodb:PutItem', 'dynamodb:GetItem', 'dynamodb:Scan', 'dynamodb:Query'],
              resources: [queryHistoryTable.tableArn, sampleQuestionsTable.tableArn]
            })
          ]
        })
      }
    });

    // Lambda function
    const queryLambda = new lambda.Function(this, `QueryLambda${suffix}`, {
      functionName: `rag-query-${suffix}`,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      role: lambdaRole,
      code: lambda.Code.fromAsset('../backend'),
      environment: {
        KENDRA_INDEX_ID: kendraIndex.attrId,
        QUERY_HISTORY_TABLE: queryHistoryTable.tableName,
        SAMPLE_QUESTIONS_TABLE: sampleQuestionsTable.tableName
      },
      timeout: cdk.Duration.minutes(5)
    });

    // API Gateway
    const api = new apigateway.RestApi(this, `RagApi${suffix}`, {
      restApiName: `rag-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
      }
    });

    const queryResource = api.root.addResource('query');
    queryResource.addMethod('POST', new apigateway.LambdaIntegration(queryLambda));

    const samplesResource = api.root.addResource('samples');
    samplesResource.addMethod('GET', new apigateway.LambdaIntegration(queryLambda));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL'
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: documentsBucket.bucketName,
      description: 'S3 Bucket for documents'
    });

    new cdk.CfnOutput(this, 'KendraIndexId', {
      value: kendraIndex.attrId,
      description: 'Kendra Index ID'
    });
  }
}
