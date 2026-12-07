
from ollama import chat

response = chat(
    model='gemma3:1b',
    messages=[{'role': 'user', 'content': 'Hello!'}],
)
print(response.message.content)