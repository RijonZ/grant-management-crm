import { app } from "./app.ts";
import { config } from "./config.ts";

app.listen(config.PORT, "127.0.0.1", () => console.log(`API: http://localhost:${config.PORT}`));
