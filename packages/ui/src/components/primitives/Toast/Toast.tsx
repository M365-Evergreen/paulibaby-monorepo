import styles from './Toast.module.css';
import ContainerSvg from './assets/container.svg';
import ButtonCloseNotificationSvg from './assets/button-close-notification.svg';

export function Toast() {
  return (
    <div className={styles.root}>
      <img className={styles.container} src={ContainerSvg} alt="" />
      <div className={styles.container2}>
        <div className={styles.container3}>
          <span className={styles.notification}>Notification</span>
        </div>
        <div className={styles.container4}>
          <span className={styles.changesHaveBeenApplied}>Changes have been applied.</span>
        </div>
      </div>
      <img className={styles.buttonCloseNotification} src={ButtonCloseNotificationSvg} alt="" />
    </div>
  );
}
export default Toast;