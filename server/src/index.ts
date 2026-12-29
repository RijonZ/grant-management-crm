import { app } from "./app.ts";
import { config } from "./config.ts";
import { reminderService } from "./services/reminder.service.ts";

app.listen(config.PORT, "127.0.0.1", () => console.log(`API: http://localhost:${config.PORT}`));
reminderService.start();
