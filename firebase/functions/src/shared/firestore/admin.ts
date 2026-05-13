import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

const projectId = process.env.GCLOUD_PROJECT;
const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp(projectId ? { projectId } : undefined);

export const db = getFirestore(app);
db.settings({
  ignoreUndefinedProperties: true,
});
export const messaging = getMessaging(app);
