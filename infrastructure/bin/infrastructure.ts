#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { RagImplementationStack112620252056 } from '../lib/infrastructure-stack';

const app = new cdk.App();
new RagImplementationStack112620252056(app, 'RagImplementationStack112620252056', {});
