# Business Data Collection Pipeline for Google Maps

## Overview

This project is a Node.js and Playwright-based business data collection pipeline designed to extract publicly available business information from Google Maps business URLs.

The pipeline allows users to:

* Collect business URLs from Google Maps search results
* Organize raw data into batches
* Convert raw URL collections into a structured URL dataset
* Scrape business details automatically
* Export collected data into CSV format

---

## Why This Project?

Business discovery and lead generation often require collecting structured business information from large volumes of location-based search results. Manually gathering this information is time-consuming, error-prone, and difficult to scale.

This project addresses that challenge by providing a multi-stage data collection pipeline capable of transforming Google Maps search results into structured business intelligence datasets.

Unlike traditional single-step scrapers, this pipeline separates data collection, URL processing, business detail extraction, and dataset generation into independent stages. This modular design improves reliability, scalability, and maintainability when working with thousands of business records.

The system has been validated on more than 10,000 business records across multiple regions in the United States and United Kingdom, achieving high extraction accuracy for business metadata including addresses, websites, phone numbers, regions, and plus codes.
---

## Project Highlights

* Validated on 10,000+ business records
* Supports multi-region business discovery
* Tested on United States and United Kingdom datasets
* Batch-based raw data processing workflow
* Automated duplicate removal
* Parallel data extraction using Playwright
* Structured CSV dataset generation
* High-accuracy address and website extraction
* Modular and scalable architecture
---

## Features

* Business Name Extraction
* Category Detection
* Phone Number Collection
* Full Address Collection
* Region Extraction
* Plus Code Extraction
* Website Detection
* CSV Export
* Parallel Processing with Playwright
* Retry Mechanism
* Resource Blocking for Faster Scraping
* Duplicate URL Removal

---

## Project Structure

```text
project/
│
├── final_scraper.js
├── convert_all_to_json.js
├── urls.json
├── output.csv
│
├── my_data_folder/
│   ├── 1.txt
│   ├── 2.txt
│   ├── 3.txt
│   ├── 4.txt
│   ├── 5.txt
│   └── 6.txt
│
├── package.json
└── package-lock.json
```

---

## Workflow

```text
Google Maps Search
        ↓
Raw Data Collection
        ↓
TXT Batch Files
        ↓
convert_all_to_json.js
        ↓
urls.json
        ↓
final_scraper.js
        ↓
output.csv
```

---

## Step 1: Collect Raw Data

Open Google Maps and search for a business category.

Examples:

* Roofing Contractors
* Restaurants
* Dentists
* Law Firms
* Plumbers
* Electricians

Scroll through the search results until all desired businesses are loaded.

Open Developer Console and run:

```javascript
JSON.stringify(
 [...document.querySelectorAll('a.hfpxzc')]
 .map(x => ({
   name: x.getAttribute('aria-label')?.replace(' · Visited link', ''),
   url: x.href
 }))
)
```

Copy the generated JSON output.

Paste the output into any TXT file inside:

```text
my_data_folder/
```

Example:

```text
1.txt
2.txt
3.txt
```

Multiple TXT files can be used to organize different business categories or regions.

---

## Step 2: Generate URLs Dataset

Run:

```bash
node convert_all_to_json.js
```

This will:

* Read all TXT files
* Extract business URLs
* Remove duplicates
* Generate urls.json

---

## Step 3: Scrape Business Details

Run:

```bash
node final_scraper.js
```

The scraper will visit each business URL and extract:

* Business Name
* Category
* Phone Number
* Address
* Region
* Plus Code
* Website

---

## Output

Results are exported to:

```text
output.csv
```

Example fields:

| Name | Category | Phone | Address | Region | PlusCode | Website |
| ---- | -------- | ----- | ------- | ------ | -------- | ------- |

---

## Installation

Install dependencies:

```bash
npm install
```

---

## Run

Generate URL dataset:

```bash
node convert_all_to_json.js
```

Run scraper:

```bash
node final_scraper.js
```

---

## Technologies Used

* Node.js
* Playwright
* JavaScript
* CSV Data Processing

---

## Use Cases

This project can be used for:

* Business intelligence research
* Market analysis
* Geographic business mapping
* Lead generation workflows
* Data engineering experiments
* Business directory creation
* Regional business trend analysis
* Academic and research projects

## Validation Results

Based on manual verification across collected datasets:

| Field        | Approximate Accuracy |
| ------------ | -------------------- |
| Address      | ~98%                 |
| Website      | ~100%                |
| Phone Number | 95%+                 |
| Region       | 95%+                 |
| Plus Code    | 95%+                 |

Validation performed on business datasets collected from multiple regions across the United States and United Kingdom.
---

## Disclaimer

This project is intended for educational, research, and data processing purposes.

Users are responsible for ensuring that their usage complies with applicable laws, website terms, and local regulations.
