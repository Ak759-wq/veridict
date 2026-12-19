// Never allow ambient production credentials to turn the offline suite into paid requests.
process.env.OPENROUTER_API_KEY = "";
process.env.AI_PROVIDER = "openrouter";
process.env.OPENROUTER_KEY = "";
