import React, { useState, useEffect } from 'react';
import './App.css';

interface SampleQuestion {
  id: string;
  question: string;
  category: string;
}

interface QueryResponse {
  answer: string;
  sources: Array<{
    title: string;
    excerpt: string;
  }>;
}

const API_BASE_URL = 'https://gbzfzyru3b.execute-api.us-east-1.amazonaws.com/prod';

function App() {
  const [question, setQuestion] = useState('');
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [sampleQuestions, setSampleQuestions] = useState<SampleQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSampleQuestions();
  }, []);

  const fetchSampleQuestions = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/samples`);
      const data = await res.json();
      setSampleQuestions(data.questions || []);
    } catch (err) {
      console.error('Error fetching sample questions:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch(`${API_BASE_URL}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: question.trim() })
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error querying:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSampleQuestionClick = (sampleQuestion: string) => {
    setQuestion(sampleQuestion);
    setResponse(null);
    setError(null);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>RAG Implementation - Document Q&A</h1>
        <p>Ask questions about SaaS architecture fundamentals</p>
      </header>

      <main className="main-content">
        <div className="query-section">
          <form onSubmit={handleSubmit} className="query-form">
            <div className="input-group">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question about the documents..."
                rows={3}
                className="question-input"
              />
              <button 
                type="submit" 
                disabled={loading || !question.trim()}
                className="submit-button"
              >
                {loading ? 'Processing...' : 'Ask Question'}
              </button>
            </div>
          </form>

          {error && (
            <div className="error-message">
              Error: {error}
            </div>
          )}

          {response && (
            <div className="response-section">
              <h3>Answer:</h3>
              <div className="answer">
                {response.answer}
              </div>
              
              {response.sources && response.sources.length > 0 && (
                <div className="sources">
                  <h4>Sources:</h4>
                  {response.sources.map((source, index) => (
                    <div key={index} className="source-item">
                      <strong>{source.title}</strong>
                      {source.excerpt && <p>{source.excerpt}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="samples-section">
          <h3>Sample Questions</h3>
          <div className="sample-questions">
            {sampleQuestions.map((sample) => (
              <button
                key={sample.id}
                onClick={() => handleSampleQuestionClick(sample.question)}
                className="sample-question-button"
              >
                <span className="category">{sample.category}</span>
                <span className="question-text">{sample.question}</span>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
