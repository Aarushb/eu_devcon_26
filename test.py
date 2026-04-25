import os
import sys
import json

try:
    from dotenv import load_dotenv
    load_dotenv()  # loads .env if present
except Exception:
    # dotenv is optional; continue if not installed
    pass

import boto3
from botocore.exceptions import BotoCoreError, ClientError

def get_env(key, default=None):
    val = os.getenv(key)
    return val if val is not None else default

def main():
    access_key = get_env("AWS_ACCESS_KEY_ID")
    secret_key = get_env("AWS_SECRET_ACCESS_KEY")
    session_token = get_env("AWS_SESSION_TOKEN")
    bedrock_api = get_env("AWS_BEDROCK_API")
    region = get_env("AWS_DEFAULT_REGION", "us-east-1")
    voice = get_env("AWS_POLLY_VOICE_ID", "Joanna")
    fmt = get_env("AWS_POLLY_OUTPUT_FORMAT", "mp3")
    text = get_env("AWS_POLLY_TEXT", "Hello from AWS Polly — this is a quick test.")

    if not access_key or not secret_key or not session_token:
        print("Error: AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY and AWS_SESSION_TOKEN must be set in the environment or via IAM role.")
        sys.exit(1)

    try:
        client = boto3.client(
            "polly",
            region_name=region,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            aws_session_token=session_token,
        )
        resp = client.synthesize_speech(Text=text, OutputFormat=fmt, VoiceId=voice)
    except (BotoCoreError, ClientError) as e:
        print("Polly request failed:", str(e))
        sys.exit(2)

    if "AudioStream" in resp:
        out_filename = f"polly_output.{fmt}"
        try:
            with open(out_filename, "wb") as f:
                f.write(resp["AudioStream"].read())
            print(f"Success: audio written to {out_filename}")
        except Exception as e:
            print("Failed to write audio file:", str(e))
            sys.exit(3)
    else:
        print("No AudioStream in response from Polly.")
        sys.exit(4)
    
    client = boto3.client(
            "bedrock-runtime",
            region_name=region,
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key,
            aws_session_token=session_token,
        )

    # Test Claude:
    # Define the model ID (Claude 3 Haiku)
    model_id = "global.anthropic.claude-sonnet-4-6"

    # Prepare the request
    payload = {
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 100,
        "messages": [
            {
                "role": "user",
                "content": "Hello Claude, are you working?"
            }
        ]
    }

    try:
        # Invoke the model
        response = client.invoke_model(
            modelId=model_id,
            body=json.dumps(payload)
        )

        # Parse and print the response
        result = json.loads(response.get("body").read())
        print("Response from Claude:")
        print(result["content"][0]["text"])

    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    main()
