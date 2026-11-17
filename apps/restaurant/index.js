// Keep the entry inside the app so native exports and HMR URLs do not traverse
// outside the app's server root when expo-router is hoisted in the workspace.
import "expo-router/entry";
