

# convert video file to encoded m3u8 format using azure functions

# download azure cli 
https://learn.microsoft.com/en-us/cli/azure/install-azure-cli?view=azure-cli-latest

# login into azure account
az login

# select subscription (may be already selected)
az account set --subscription "<your-subscription-id>"

# create resource group
az group create \
  --name video-hls-rg \
  --location centralindia

# create storage account

az storage account create \
  --name videohlsstorage123 \
  --resource-group video-hls-rg \
  --location centralindia \
  --sku Standard_LRS


# create container in storage account
az storage container create \
  --account-name videohlsstorage123 \
  --name video-input \
  --auth-mode login

az storage container create \
  --account-name videohlsstorage123 \
  --name video-output \
  --auth-mode login


# create function app

az functionapp create \
  --resource-group video-hls-rg \
  --consumption-plan-location centralindia \
  --os-type Linux \
  --runtime node \
  --runtime-version 20 \
  --functions-version 4 \
  --name video-hls-func-linux \
  --storage-account videohlsstorage123


# create function project locally

npm install -g azure-functions-core-tools@4

func init hls-function --worker-runtime node --language typescript
cd hls-function

func new \
  --name VideoBlobTrigger \
  --template "Azure Blob Storage trigger"

( you can use this repository as function trigger template )


# download ffmpeg (you can execute following command for download ffmpeg )

cd bin

wget https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz

tar -xvf ffmpeg-release-amd64-static.tar.xz

mv ffmpeg-*-static/ffmpeg .

rm -rf ffmpeg-*

cd ../

chmod +x bin/ffmpeg




# deploy function app

npm run build

func azure functionapp publish video-hls-func-linux


Congratulations!




# Azure Video Encoding Pipeline: MP4 to HLS (M3U8)

A serverless video encoding solution that automatically converts MP4 videos to HLS (M3U8) format using Azure Functions, Azure Blob Storage, and FFmpeg.

## 🎯 Overview

When a video is uploaded to Azure Blob Storage, this pipeline automatically:
- Detects the new video file via Blob Trigger
- Downloads and processes it using FFmpeg
- Converts to HLS format (.m3u8 playlist + .ts segments)
- Uploads encoded output back to Azure Blob Storage

**No Azure Media Services required** - uses custom FFmpeg processing in Azure Functions.

## ✨ Features

- ⚡ Serverless architecture with Azure Functions
- 🔄 Automatic triggering on video upload
- 📦 HLS streaming format output
- 🐧 Linux-based deployment
- 📝 TypeScript support
- 🎬 FFmpeg static binary included
- 💰 Cost-effective consumption plan

## 🛠️ Tech Stack

- **Azure Functions** (v4, Linux Runtime)
- **Node.js** 20
- **TypeScript**
- **Azure Blob Storage**
- **FFmpeg** (static build)

## 📋 Prerequisites

Before you begin, ensure you have:

- [Azure Account](https://azure.microsoft.com/free/) (with active subscription)
- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli) installed
- [Node.js](https://nodejs.org/) v20 or higher
- [Azure Functions Core Tools](https://learn.microsoft.com/en-us/azure/azure-functions/functions-run-local) v4
- Linux, macOS, or WSL environment (recommended)

## 🚀 Quick Start

### 1. Install Azure CLI

Download and install from: https://learn.microsoft.com/en-us/cli/azure/install-azure-cli

### 2. Login to Azure
```bash
az login
```

### 3. Set Your Subscription
```bash
az account set --subscription "<your-subscription-id>"
```

> 💡 **Tip**: Find your subscription ID with `az account list --output table`

## 📦 Azure Resource Setup

### Create Resource Group
```bash
az group create \
  --name video-hls-rg \
  --location centralindia
```

### Create Storage Account
```bash
az storage account create \
  --name videohlsstorage123 \
  --resource-group video-hls-rg \
  --location centralindia \
  --sku Standard_LRS
```

> ⚠️ **Note**: Storage account names must be globally unique. Change `videohlsstorage123` to your preferred name.

### Create Blob Containers

**Input container** (for uploading videos):
```bash
az storage container create \
  --account-name videohlsstorage123 \
  --name video-input \
  --auth-mode login
```

**Output container** (for encoded videos):
```bash
az storage container create \
  --account-name videohlsstorage123 \
  --name video-output \
  --auth-mode login
```

### Create Function App
```bash
az functionapp create \
  --resource-group video-hls-rg \
  --consumption-plan-location centralindia \
  --os-type Linux \
  --runtime node \
  --runtime-version 20 \
  --functions-version 4 \
  --name video-hls-func-linux \
  --storage-account videohlsstorage123
```

> ⚠️ **Note**: Function app names must be globally unique. Change `video-hls-func-linux` if needed.

## 💻 Local Development Setup

### Install Azure Functions Core Tools
```bash
npm install -g azure-functions-core-tools@4
```

### Initialize Function Project (Optional - if starting from scratch)
```bash
func init hls-function --worker-runtime node --language typescript
cd hls-function
func new \
  --name VideoBlobTrigger \
  --template "Azure Blob Storage trigger"
```

> 💡 **Recommended**: Clone this repository instead to use the pre-configured template.

### Clone This Repository
```bash
git clone https://github.com/yourusername/azure-video-hls-encoder.git
cd azure-video-hls-encoder
npm install
```

## 🎬 FFmpeg Setup

### Download FFmpeg Static Binary
```bash
# Create bin directory if it doesn't exist
mkdir -p bin
cd bin

# Download FFmpeg static build
wget https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz

# Extract
tar -xvf ffmpeg-release-amd64-static.tar.xz

# Move binary to bin directory
mv ffmpeg-*-static/ffmpeg .

# Clean up
rm -rf ffmpeg-*-static ffmpeg-release-amd64-static.tar.xz

# Return to project root
cd ..

# Make executable
chmod +x bin/ffmpeg
```

### Verify FFmpeg Installation
```bash
./bin/ffmpeg -version
```

## 🚢 Deployment

### Build the Project
```bash
npm run build
```

### Deploy to Azure
```bash
func azure functionapp publish video-hls-func-linux
```

> Replace `video-hls-func-linux` with your function app name if different.

## 🧪 Testing

### Upload a Test Video
```bash
az storage blob upload \
  --account-name videohlsstorage123 \
  --container-name video-input \
  --name test-video.mp4 \
  --file /path/to/your/video.mp4 \
  --auth-mode login
```

### Monitor Function Execution
```bash
func azure functionapp logstream video-hls-func-linux
```

### Check Output
```bash
az storage blob list \
  --account-name videohlsstorage123 \
  --container-name video-output \
  --output table \
  --auth-mode login
```

## 📁 Project Structure
```
azure-video-hls-encoder/
├── bin/
│   └── ffmpeg              # FFmpeg static binary
├── src/
│   └── functions/
│       └── VideoBlobTrigger.ts
├── package.json
├── tsconfig.json
├── host.json
└── README.md
```

## ⚙️ Configuration

Key environment variables are automatically configured by Azure Functions:

- `AzureWebJobsStorage`: Storage account connection
- Blob trigger path: `video-input/{name}`
- Output path: `video-output/`

## 🔍 Troubleshooting

### Function not triggering?
- Verify blob containers exist
- Check function app logs: `func azure functionapp logstream video-hls-func-linux`
- Ensure storage account connection is configured

### FFmpeg errors?
- Verify FFmpeg binary permissions: `chmod +x bin/ffmpeg`
- Check FFmpeg path in function code
- Ensure Linux static build is used

### Deployment fails?
- Check function app name is unique
- Verify all resources are in the same region
- Ensure you have proper Azure permissions

## 🧹 Cleanup

To delete all resources and avoid charges:
```bash
az group delete --name video-hls-rg --yes --no-wait
```

## 📝 License

MIT License - feel free to use this project for your needs.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues or questions, please open a GitHub issue.

---

**⭐ If this project helped you, please consider giving it a star!**